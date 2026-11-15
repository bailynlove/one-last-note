import { fetchSessionUser } from '../lib/auth';
import { listKnowledgeBases } from '../lib/knowledge-bases';
import { readSessionToken } from '../lib/session';
import { LandingPage } from './LandingPage';
import { WorkspaceHome } from './WorkspaceHome';

export const dynamic = 'force-dynamic';

export default async function WorkspacePage() {
  const sessionToken = await readSessionToken();
  const user = sessionToken ? await fetchSessionUser(sessionToken) : null;

  if (!sessionToken || !user) {
    return <LandingPage />;
  }

  const knowledgeBases = await listKnowledgeBases(sessionToken);
  const items = knowledgeBases.ok ? knowledgeBases.data : [];

  return (
    <WorkspaceHome
      displayName={user.displayName}
      items={items}
      error={knowledgeBases.ok ? undefined : knowledgeBases.detail}
    />
  );
}
