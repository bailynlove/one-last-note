import { loadWebConfig } from '@oln/config';
import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { AddNoteTrigger } from '../../../components/AddNoteModal';
import { ArrowRightIcon } from '../../../components/Icons';
import { KnowledgeBaseShell } from '../../../components/KnowledgeBaseShell';
import shellStyles from '../../../components/kb-shell.module.css';
import { fetchSessionUser } from '../../../lib/auth';
import {
  getKnowledgeBase,
  listInvitations,
  listJoinLinks,
  listMembers,
  type Member,
  pendingOwnershipTransfer,
} from '../../../lib/knowledge-bases';
import { listTrash } from '../../../lib/lifecycle';
import { fileTypeChip, formatBytes, listNotes } from '../../../lib/notes';
import { readSessionToken } from '../../../lib/session';
import styles from '../../workspace.module.css';
import {
  cancelOwnershipTransferAction,
  changeRoleAction,
  createJoinLinkAction,
  inviteAction,
  removeMemberAction,
  resendInvitationAction,
  revokeInvitationAction,
  revokeJoinLinkAction,
  transferOwnershipAction,
  updateKnowledgeBaseAction,
} from '../actions';
import { deleteKnowledgeBaseAction, restoreAssociationAction } from '../lifecycle-actions';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const token = await readSessionToken();
  if (!token) {
    return { title: 'Knowledge Base' };
  }
  const { id } = await params;
  const result = await getKnowledgeBase(token, id);
  return { title: result.ok ? result.data.name : 'Knowledge Base' };
}

function memberInitials(displayName: string): string {
  return (
    displayName
      .trim()
      .split(/\s+/)
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'U'
  );
}

function formatRole(role: string): string {
  return role.charAt(0).toUpperCase() + role.slice(1);
}

export default async function KnowledgeBasePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const token = await readSessionToken();
  const { id } = await params;
  if (!token) {
    redirect(`/login?next=/knowledge-bases/${id}`);
  }
  const query = await searchParams;
  const [access, currentUser] = await Promise.all([
    getKnowledgeBase(token, id),
    fetchSessionUser(token),
  ]);
  if (!access.ok) {
    if (access.status === 404) {
      notFound();
    }
    return (
      <main className={styles.page}>
        <p className={`${styles.notice} ${styles.error}`}>{access.detail}</p>
      </main>
    );
  }

  const knowledgeBase = access.data;
  const members = await listMembers(token, id);
  if (!members.ok) {
    return (
      <main className={styles.page}>
        <p className={`${styles.notice} ${styles.error}`}>{members.detail}</p>
      </main>
    );
  }

  const canManage = knowledgeBase.role === 'owner' || knowledgeBase.role === 'manager';
  const isOwner = knowledgeBase.role === 'owner';
  const notes = await listNotes(token, id);
  const trash = canManage ? await listTrash(token, id) : null;
  const [invitations, joinLinks, pendingTransfer] = await Promise.all([
    canManage ? listInvitations(token, id) : Promise.resolve(null),
    isOwner ? listJoinLinks(token, id) : Promise.resolve(null),
    isOwner ? pendingOwnershipTransfer(token, id) : Promise.resolve(null),
  ]);
  const managers = members.data.filter((member) => member.role === 'manager');
  const joinToken = (await cookies()).get('oln_join_preview')?.value ?? null;
  const transferId =
    typeof query.transferId === 'string'
      ? query.transferId
      : pendingTransfer?.ok
        ? (pendingTransfer.data?.id ?? null)
        : null;
  const transferTargetId = pendingTransfer?.ok ? pendingTransfer.data?.toUserId : null;
  const transferTarget = transferTargetId
    ? members.data.find((member) => member.userId === transferTargetId)
    : null;
  const config = loadWebConfig();
  const joinUrl = joinToken ? new URL(`/join/${joinToken}`, config.WEB_APP_URL).toString() : null;

  return (
    <KnowledgeBaseShell
      id={id}
      name={knowledgeBase.name}
      role={knowledgeBase.role}
      active="overview"
      displayName={currentUser?.displayName}
      counts={{
        notes: notes.ok ? notes.data.length : undefined,
        members: members.data.length,
        invitations: invitations?.ok ? invitations.data.length : undefined,
        joinLinks: joinLinks?.ok ? joinLinks.data.length : undefined,
        trash: trash?.ok ? trash.data.associations.length : undefined,
      }}
    >
      <header className={shellStyles.pageHeader}>
        <div>
          <p className={shellStyles.headerKicker}>
            KNOWLEDGE BASE · {knowledgeBase.role.toUpperCase()}
          </p>
          <h1 className={shellStyles.heading}>{knowledgeBase.name}</h1>
          <p
            className={`${shellStyles.lede} ${
              knowledgeBase.description ? '' : shellStyles.ledeMuted
            }`}
          >
            {knowledgeBase.description || 'No description yet.'}
          </p>
        </div>

        {canManage ? (
          <div className={shellStyles.headerActions}>
            <AddNoteTrigger knowledgeBaseId={id} returnTo={`/knowledge-bases/${id}`} />
          </div>
        ) : null}
      </header>

      {typeof query.error === 'string' ? (
        <p className={shellStyles.errorBanner} role="alert">
          {query.error}
        </p>
      ) : null}
      {typeof query.saved === 'string' ? (
        <p className={shellStyles.noticeBanner} role="status">
          Saved.
        </p>
      ) : null}

      <div className={shellStyles.sheetStack}>
        {notes.ok ? (
          <section className={shellStyles.sheetCard} id="notes">
            <div className={shellStyles.sheetHeader}>
              <div className={shellStyles.sheetTitleGroup}>
                <h2 className={shellStyles.sheetTitle}>Notes</h2>
                <span className={shellStyles.countPill}>{notes.data.length}</span>
              </div>
              <Link href={`/knowledge-bases/${id}/notes`} className={shellStyles.sectionLink}>
                <span>All Notes</span>
                <ArrowRightIcon size={14} />
              </Link>
            </div>

            {notes.data.length === 0 ? (
              <div className={shellStyles.emptyWell}>
                No Notes yet.{' '}
                {canManage
                  ? 'Use + Add Note above to upload a file or capture a web page.'
                  : 'Notes added by Managers or the Owner will appear here.'}
              </div>
            ) : (
              <ul className={shellStyles.noteList}>
                {notes.data.map((note) => (
                  <li key={note.id} className={shellStyles.noteRow}>
                    <div className={shellStyles.noteRowMain}>
                      <span className={shellStyles.fileKindChip}>
                        {fileTypeChip(note.latestRevision?.originalFilename)}
                      </span>
                      <div className={shellStyles.noteRowText}>
                        <Link
                          className={shellStyles.noteTitleLink}
                          href={`/notes/${note.id}?kb=${id}`}
                        >
                          {note.title}
                        </Link>
                        {note.latestRevision ? (
                          <div className={shellStyles.noteMeta}>
                            <span>{note.latestRevision.originalFilename}</span>
                            <span aria-hidden="true">·</span>
                            <span>{formatBytes(note.latestRevision.byteSize)}</span>
                            <span className={shellStyles.statusChip}>
                              {note.latestRevision.status}
                            </span>
                          </div>
                        ) : null}
                      </div>
                    </div>
                    <Link
                      className={shellStyles.openActionLink}
                      href={`/notes/${note.id}?kb=${id}`}
                    >
                      <span>Open</span>
                      <ArrowRightIcon size={14} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ) : (
          <p className={shellStyles.errorBanner} role="alert">
            {notes.detail}
          </p>
        )}

        {joinUrl && isOwner ? (
          <section className={`${shellStyles.sheetCard} ${shellStyles.highlightBanner}`}>
            <div className={shellStyles.sheetHeader}>
              <div className={shellStyles.sheetTitleGroup}>
                <h2 className={shellStyles.sheetTitle}>Join link created</h2>
                <span className={shellStyles.rolePill}>Shareable</span>
              </div>
            </div>
            <p className={shellStyles.mutedCopy}>
              Anyone signed in who opens this link can join with the role you chose. Revoke it below
              when it has served its purpose.
            </p>
            <code className={shellStyles.codeWell}>{joinUrl}</code>
          </section>
        ) : null}

        {transferId ? (
          <section className={`${shellStyles.sheetCard} ${shellStyles.highlightBanner}`}>
            <div className={shellStyles.sheetHeader}>
              <div className={shellStyles.sheetTitleGroup}>
                <h2 className={shellStyles.sheetTitle}>Ownership transfer started</h2>
                <span className={shellStyles.rolePill}>Awaiting Manager</span>
              </div>
            </div>
            <p className={shellStyles.mutedCopy}>
              {transferTarget
                ? `Send this link to ${transferTarget.displayName}. Ownership changes only after they accept.`
                : 'Send this link to the Manager. Ownership changes only after they accept.'}
            </p>
            <code className={shellStyles.codeWell}>
              {new URL(`/ownership-transfers/${transferId}`, config.WEB_APP_URL).toString()}
            </code>
            <form action={cancelOwnershipTransferAction} className={shellStyles.bannerForm}>
              <input type="hidden" name="id" value={id} />
              <input type="hidden" name="transferId" value={transferId} />
              <button className={shellStyles.dangerBtn} type="submit">
                Cancel transfer
              </button>
            </form>
          </section>
        ) : null}

        <section className={shellStyles.sheetCard} id="members">
          <div className={shellStyles.sheetHeader}>
            <div className={shellStyles.sheetTitleGroup}>
              <h2 className={shellStyles.sheetTitle}>Members</h2>
              <span className={shellStyles.countPill}>{members.data.length}</span>
            </div>
          </div>
          <div className={shellStyles.tableWrap}>
            <table className={shellStyles.editorialTable}>
              <thead>
                <tr>
                  <th scope="col">Person</th>
                  <th scope="col">Role</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {members.data.map((member: Member) => {
                  const canChange = isOwner && member.role !== 'owner';
                  const isSelf = member.userId === currentUser?.id;
                  const canRemove =
                    member.role !== 'owner' &&
                    (isOwner ||
                      (knowledgeBase.role === 'manager' && member.role === 'viewer') ||
                      isSelf);
                  return (
                    <tr key={member.userId}>
                      <td>
                        <div className={shellStyles.memberPerson}>
                          <span className={shellStyles.memberAvatar} aria-hidden="true">
                            {memberInitials(member.displayName)}
                          </span>
                          <div>
                            <strong>{member.displayName}</strong>
                            <div className={shellStyles.memberMeta}>{member.email}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        {canChange ? (
                          <form action={changeRoleAction} className={shellStyles.inlineControlForm}>
                            <input type="hidden" name="id" value={id} />
                            <input type="hidden" name="userId" value={member.userId} />
                            <select
                              className={shellStyles.select}
                              name="role"
                              defaultValue={member.role}
                            >
                              <option value="manager">Manager</option>
                              <option value="viewer">Viewer</option>
                            </select>
                            <button className={shellStyles.secondaryBtn} type="submit">
                              Update
                            </button>
                          </form>
                        ) : (
                          <span className={shellStyles.rolePill}>{formatRole(member.role)}</span>
                        )}
                      </td>
                      <td>
                        {canRemove ? (
                          <form action={removeMemberAction}>
                            <input type="hidden" name="id" value={id} />
                            <input type="hidden" name="userId" value={member.userId} />
                            <button className={shellStyles.dangerBtn} type="submit">
                              Remove
                            </button>
                          </form>
                        ) : (
                          <span className={shellStyles.memberMeta}>—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {canManage ? (
          <section className={shellStyles.sheetCard} id="invitations">
            <div className={shellStyles.sheetHeader}>
              <div className={shellStyles.sheetTitleGroup}>
                <h2 className={shellStyles.sheetTitle}>Invitations</h2>
                <span className={shellStyles.countPill}>
                  {invitations?.ok ? invitations.data.length : 0}
                </span>
              </div>
              <span className={shellStyles.rolePill}>Email invite</span>
            </div>

            <form action={inviteAction} className={shellStyles.horizontalForm}>
              <input type="hidden" name="id" value={id} />
              <label className={`${shellStyles.field} ${shellStyles.fieldGrow}`}>
                <span>Email</span>
                <input
                  className={shellStyles.input}
                  name="email"
                  type="email"
                  placeholder="collaborator@example.com"
                  required
                />
              </label>
              <label className={shellStyles.field}>
                <span>Role</span>
                <select className={shellStyles.select} name="role" defaultValue="viewer">
                  <option value="viewer">Viewer</option>
                  {isOwner ? <option value="manager">Manager</option> : null}
                </select>
              </label>
              <button className={shellStyles.primaryBtn} type="submit">
                Send invitation
              </button>
            </form>

            {invitations?.ok && invitations.data.length > 0 ? (
              <div className={`${shellStyles.tableWrap} ${shellStyles.tableSpaced}`}>
                <table className={shellStyles.editorialTable}>
                  <thead>
                    <tr>
                      <th scope="col">Email</th>
                      <th scope="col">Role</th>
                      <th scope="col">Expires</th>
                      <th scope="col">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invitations.data.map((invitation) => (
                      <tr key={invitation.id}>
                        <td>{invitation.email}</td>
                        <td>
                          <span className={shellStyles.rolePill}>
                            {formatRole(invitation.role)}
                          </span>
                        </td>
                        <td className={shellStyles.memberMeta}>
                          {new Date(invitation.expiresAt).toLocaleDateString()}
                        </td>
                        <td>
                          <div className={shellStyles.rowActions}>
                            <form action={resendInvitationAction}>
                              <input type="hidden" name="id" value={id} />
                              <input type="hidden" name="invitationId" value={invitation.id} />
                              <button className={shellStyles.secondaryBtn} type="submit">
                                Resend
                              </button>
                            </form>
                            <form action={revokeInvitationAction}>
                              <input type="hidden" name="id" value={id} />
                              <input type="hidden" name="invitationId" value={invitation.id} />
                              <button className={shellStyles.dangerBtn} type="submit">
                                Revoke
                              </button>
                            </form>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className={shellStyles.mutedCopySpaced}>No pending invitations.</p>
            )}
          </section>
        ) : null}

        {isOwner ? (
          <section className={shellStyles.sheetCard} id="join-links">
            <div className={shellStyles.sheetHeader}>
              <div className={shellStyles.sheetTitleGroup}>
                <h2 className={shellStyles.sheetTitle}>Join links</h2>
                <span className={shellStyles.countPill}>
                  {joinLinks?.ok ? joinLinks.data.length : 0}
                </span>
              </div>
              <span className={shellStyles.rolePill}>Owner</span>
            </div>

            <p className={`${shellStyles.mutedCopy} ${shellStyles.spacedIntro}`}>
              A join link can be used more than once until it expires or you revoke it.
            </p>

            <form action={createJoinLinkAction} className={shellStyles.horizontalForm}>
              <input type="hidden" name="id" value={id} />
              <label className={shellStyles.field}>
                <span>Role</span>
                <select className={shellStyles.select} name="role" defaultValue="viewer">
                  <option value="viewer">Viewer</option>
                  <option value="manager">Manager</option>
                </select>
              </label>
              <label className={shellStyles.field}>
                <span>Expires in days</span>
                <input
                  className={shellStyles.input}
                  name="expiresInDays"
                  type="number"
                  min={1}
                  max={30}
                  defaultValue={7}
                />
              </label>
              <button className={shellStyles.primaryBtn} type="submit">
                Create link
              </button>
            </form>

            {joinLinks?.ok && joinLinks.data.length > 0 ? (
              <div className={`${shellStyles.tableWrap} ${shellStyles.tableSpaced}`}>
                <table className={shellStyles.editorialTable}>
                  <thead>
                    <tr>
                      <th scope="col">Role</th>
                      <th scope="col">Expires</th>
                      <th scope="col">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {joinLinks.data.map((link) => (
                      <tr key={link.id}>
                        <td>
                          <span className={shellStyles.rolePill}>{formatRole(link.role)}</span>
                        </td>
                        <td className={shellStyles.memberMeta}>
                          {new Date(link.expiresAt).toLocaleDateString()}
                        </td>
                        <td>
                          <form action={revokeJoinLinkAction}>
                            <input type="hidden" name="id" value={id} />
                            <input type="hidden" name="joinLinkId" value={link.id} />
                            <button className={shellStyles.dangerBtn} type="submit">
                              Revoke
                            </button>
                          </form>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className={shellStyles.mutedCopySpaced}>No active join links.</p>
            )}
          </section>
        ) : null}

        {canManage && trash?.ok ? (
          <section className={shellStyles.sheetCard} id="trash">
            <div className={shellStyles.sheetHeader}>
              <div className={shellStyles.sheetTitleGroup}>
                <h2 className={shellStyles.sheetTitle}>Trash</h2>
                <span className={shellStyles.countPill}>{trash.data.associations.length}</span>
              </div>
              <span className={shellStyles.rolePill}>30-day recovery</span>
            </div>

            {trash.data.associations.length === 0 ? (
              <p className={shellStyles.mutedCopy}>No Notes are in Trash.</p>
            ) : (
              <ul className={shellStyles.noteList}>
                {trash.data.associations.map((item) => {
                  const days = Math.max(
                    0,
                    Math.ceil((new Date(item.purgeAfter).getTime() - Date.now()) / 86_400_000),
                  );
                  return (
                    <li key={item.noteId} className={shellStyles.trashRow}>
                      <span>
                        <span className={shellStyles.trashTitle}>{item.noteTitle}</span>
                        <span className={shellStyles.purgeBadge}>{days} days until purge</span>
                      </span>
                      <form action={restoreAssociationAction}>
                        <input type="hidden" name="id" value={id} />
                        <input type="hidden" name="noteId" value={item.noteId} />
                        <button className={shellStyles.secondaryBtn} type="submit">
                          Restore
                        </button>
                      </form>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        ) : null}

        {isOwner ? (
          <section className={shellStyles.sheetCard} id="settings">
            <div className={shellStyles.sheetHeader}>
              <div className={shellStyles.sheetTitleGroup}>
                <h2 className={shellStyles.sheetTitle}>Settings</h2>
              </div>
              <span className={shellStyles.rolePill}>Owner</span>
            </div>

            <form action={updateKnowledgeBaseAction} className={shellStyles.stackForm}>
              <input type="hidden" name="id" value={id} />
              <label className={shellStyles.field}>
                <span>Name</span>
                <input
                  className={shellStyles.input}
                  name="name"
                  defaultValue={knowledgeBase.name}
                  maxLength={120}
                  required
                />
              </label>
              <label className={shellStyles.field}>
                <span>Description</span>
                <textarea
                  className={shellStyles.textarea}
                  name="description"
                  defaultValue={knowledgeBase.description ?? ''}
                  maxLength={1000}
                />
              </label>
              <div>
                <button className={shellStyles.primaryBtn} type="submit">
                  Save settings
                </button>
              </div>
            </form>
          </section>
        ) : null}

        {isOwner && managers.length > 0 ? (
          <section className={shellStyles.sheetCard}>
            <div className={shellStyles.sheetHeader}>
              <div className={shellStyles.sheetTitleGroup}>
                <h2 className={shellStyles.sheetTitle}>Transfer ownership</h2>
              </div>
              <span className={shellStyles.rolePill}>Owner only</span>
            </div>
            <p className={shellStyles.mutedCopy}>
              Choose a Manager. They become Owner only after accepting; you become a Manager.
            </p>
            <form action={transferOwnershipAction} className={shellStyles.transferRow}>
              <input type="hidden" name="id" value={id} />
              <select
                className={`${shellStyles.select} ${shellStyles.transferSelect}`}
                name="toUserId"
                defaultValue={managers[0]?.userId}
              >
                {managers.map((manager) => (
                  <option key={manager.userId} value={manager.userId}>
                    {manager.displayName} ({manager.email})
                  </option>
                ))}
              </select>
              <button className={shellStyles.primaryBtn} type="submit">
                Start transfer
              </button>
            </form>
          </section>
        ) : null}

        {isOwner ? (
          <section className={`${shellStyles.sheetCard} ${shellStyles.dangerSheet}`}>
            <div className={shellStyles.sheetHeader}>
              <div className={shellStyles.sheetTitleGroup}>
                <h2 className={shellStyles.sheetTitle}>Delete Knowledge Base</h2>
              </div>
              <span className={shellStyles.rolePill}>Danger zone</span>
            </div>
            <p className={shellStyles.dangerLead}>
              This moves the Knowledge Base and its Notes here to Trash for 30 days. Notes shared
              with other Knowledge Bases stay available there.
            </p>
            <form action={deleteKnowledgeBaseAction} className={shellStyles.stackForm}>
              <input type="hidden" name="id" value={id} />
              <input type="hidden" name="expectedName" value={knowledgeBase.name} />
              <label className={shellStyles.field}>
                <span>Type {knowledgeBase.name} to confirm</span>
                <input className={shellStyles.input} name="confirmName" required />
              </label>
              <div>
                <button
                  className={`${shellStyles.dangerBtn} ${shellStyles.dangerBtnSolid}`}
                  type="submit"
                >
                  Move Knowledge Base to Trash
                </button>
              </div>
            </form>
          </section>
        ) : null}
      </div>
    </KnowledgeBaseShell>
  );
}
