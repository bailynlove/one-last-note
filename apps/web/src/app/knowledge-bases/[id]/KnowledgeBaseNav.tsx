import type { KnowledgeBaseRole } from '@oln/domain';
import styles from '../../workspace.module.css';

type Props = {
  id: string;
  role: KnowledgeBaseRole;
  active: 'overview' | 'notes';
};

export function KnowledgeBaseNav({ id, role, active }: Props) {
  const canManage = role === 'owner' || role === 'manager';
  const isOwner = role === 'owner';
  const link = (key: Props['active'], href: string, label: string) => (
    <li>
      <a className={`${styles.kbLink} ${active === key ? styles.kbLinkActive : ''}`} href={href}>
        {label}
      </a>
    </li>
  );

  return (
    <aside className={styles.sidebar}>
      <p className={styles.sidebarHeading}>This Knowledge Base</p>
      <ul className={styles.kbList}>
        {link('overview', `/knowledge-bases/${id}`, 'Overview')}
        {link('notes', `/knowledge-bases/${id}/notes`, 'Notes')}
        <li>
          <a className={styles.kbLink} href={`/knowledge-bases/${id}/relations`}>
            Relations
          </a>
        </li>
        <li>
          <a className={styles.kbLink} href={`/knowledge-bases/${id}#members`}>
            Members
          </a>
        </li>
        <li>
          <a className={styles.kbLink} href={`/knowledge-bases/${id}/extensions`}>
            App Extensions
          </a>
        </li>
        {canManage ? (
          <li>
            <a className={styles.kbLink} href={`/knowledge-bases/${id}#invitations`}>
              Invitations
            </a>
          </li>
        ) : null}
        {canManage ? (
          <li>
            <a className={styles.kbLink} href={`/knowledge-bases/${id}#trash`}>
              Trash
            </a>
          </li>
        ) : null}
        {isOwner ? (
          <li>
            <a className={styles.kbLink} href={`/knowledge-bases/${id}#join-links`}>
              Join links
            </a>
          </li>
        ) : null}
      </ul>
    </aside>
  );
}
