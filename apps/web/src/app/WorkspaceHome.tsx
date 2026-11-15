import { Button } from '@astryxdesign/core/Button';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { Link } from '@astryxdesign/core/Link';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import type { KnowledgeBaseAccess } from '../lib/knowledge-bases';
import styles from './workspace-home.module.css';

type WorkspaceHomeProps = {
  displayName: string;
  items: KnowledgeBaseAccess[];
  error?: string;
};

function initials(displayName: string): string {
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

export function WorkspaceHome({ displayName, items, error }: WorkspaceHomeProps) {
  return (
    <main className={styles.shell}>
      <HStack as="header" className={styles.topbar} gap={5} vAlign="center">
        <Link href="/" className={styles.brand} color="primary" weight="semibold" isStandalone>
          <Text as="span" className={styles.brandMark} aria-hidden="true">
            1
          </Text>
          <Text as="span">One Last Note</Text>
        </Link>
        <VStack className={styles.workspaceContext} gap={0}>
          <Text as="span" className={styles.contextLabel}>
            Workspace
          </Text>
          <Text as="span" weight="semibold">
            {items.length} {items.length === 1 ? 'Knowledge Base' : 'Knowledge Bases'}
          </Text>
        </VStack>
        <HStack className={styles.account} gap={3} vAlign="center">
          <Text type="supporting" color="secondary" className={styles.accountName}>
            {displayName}
          </Text>
          <Text as="span" className={styles.avatar} aria-label={`Signed in as ${displayName}`}>
            {initials(displayName)}
          </Text>
          <form action="/logout" method="post">
            <Button label="Sign out" variant="ghost" size="sm" type="submit" />
          </form>
        </HStack>
      </HStack>

      <HStack className={styles.layout} gap={0} align="stretch">
        <VStack as="aside" className={styles.sidebar} gap={0} aria-label="Workspace navigation">
          <nav aria-label="Workspace">
            <ul className={styles.navList}>
              <li>
                <Link href="/" className={`${styles.navLink} ${styles.navLinkActive}`} isStandalone>
                  <Icon icon="viewColumns" size="sm" />
                  Knowledge Bases
                </Link>
              </li>
              <li>
                <Link href="/knowledge-bases/new" className={styles.navLink} isStandalone>
                  <Icon icon="upload" size="sm" />
                  New Knowledge Base
                </Link>
              </li>
              <li>
                <Link href="/settings/agent-tokens" className={styles.navLink} isStandalone>
                  <Icon icon="copy" size="sm" />
                  Agent access
                </Link>
              </li>
            </ul>
          </nav>
          <VStack className={styles.sidebarFoot} gap={1}>
            <Text weight="semibold">{displayName}&apos;s workspace</Text>
            <Text type="supporting" color="secondary">
              Notes, sources, and discussions in one place.
            </Text>
          </VStack>
        </VStack>

        <VStack as="section" className={styles.main} gap={0}>
          <HStack
            as="header"
            className={styles.contextHeader}
            hAlign="between"
            vAlign="end"
            gap={5}
          >
            <VStack gap={2} align="start">
              <Text className={styles.eyebrow}>Workspace / Knowledge Bases</Text>
              <Heading level={1} className={styles.heading}>
                Knowledge bases
              </Heading>
              <Text as="p" color="secondary" className={styles.lede}>
                Choose a space to collect, read, and connect your notes.
              </Text>
            </VStack>
            <Button
              href="/knowledge-bases/new"
              label="New Knowledge Base"
              variant="primary"
              className={styles.primaryAction}
              endContent={<Icon icon="upload" />}
            />
          </HStack>

          {error ? (
            <Text as="p" className={styles.errorNotice} role="alert">
              {error}
            </Text>
          ) : null}

          <HStack className={styles.library} gap={5} align="start">
            <VStack as="aside" className={styles.libraryAside} gap={3}>
              <Heading level={2}>Your library</Heading>
              <Text as="p" color="secondary">
                Each Knowledge Base keeps its own Notes, annotations, members, and Relations.
              </Text>
              <dl className={styles.libraryFacts}>
                <HStack hAlign="between" gap={2}>
                  <dt>Spaces</dt>
                  <dd>{items.length}</dd>
                </HStack>
                <HStack hAlign="between" gap={2}>
                  <dt>Access</dt>
                  <dd>Role based</dd>
                </HStack>
                <HStack hAlign="between" gap={2}>
                  <dt>Recovery</dt>
                  <dd>30-day Trash</dd>
                </HStack>
              </dl>
              <Button
                href="/settings/agent-tokens"
                label="Manage Agent access"
                variant="secondary"
              />
            </VStack>

            <VStack
              as="section"
              className={styles.collection}
              gap={0}
              aria-label="Knowledge Base list"
            >
              <HStack className={styles.collectionToolbar} hAlign="between" vAlign="center">
                <Text className={styles.eyebrow}>Your spaces</Text>
                <Text type="supporting" color="secondary">
                  {items.length} {items.length === 1 ? 'space' : 'spaces'}
                </Text>
              </HStack>

              {items.length === 0 ? (
                <VStack className={styles.emptyState} gap={3} align="start">
                  <Heading level={2}>Nothing here yet</Heading>
                  <Text as="p" color="secondary">
                    Create your first Knowledge Base. You become its Owner and can invite others.
                  </Text>
                  <Button
                    href="/knowledge-bases/new"
                    label="Create a Knowledge Base"
                    variant="primary"
                    className={styles.primaryAction}
                  />
                </VStack>
              ) : (
                <ul className={styles.noteList}>
                  {items.map((knowledgeBase) => (
                    <li key={knowledgeBase.id}>
                      <a className={styles.noteRow} href={`/knowledge-bases/${knowledgeBase.id}`}>
                        <Text as="span" className={styles.fileBadge} aria-hidden="true">
                          KB
                        </Text>
                        <VStack className={styles.noteCopy} gap={1}>
                          <Text weight="semibold">{knowledgeBase.name}</Text>
                          <Text as="span" type="supporting" color="secondary" maxLines={1}>
                            {knowledgeBase.description || 'No description yet.'}
                          </Text>
                        </VStack>
                        <Text as="span" className={styles.entryRole}>
                          {knowledgeBase.role}
                        </Text>
                        <Icon icon="chevronRight" color="secondary" size="sm" />
                      </a>
                    </li>
                  ))}
                </ul>
              )}
              <Text as="p" className={styles.collectionFoot}>
                Membership decides what you can change. Original files and Revisions are preserved.
              </Text>
            </VStack>
          </HStack>
        </VStack>
      </HStack>
    </main>
  );
}
