import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const CONFIG_PATH = resolve(__dirname, 'config.json');
const OUT_PATH = resolve(__dirname, 'data', 'github.json');

const QUERY = `
query ProfileData($login: String!, $after: String) {
  user(login: $login) {
    login
    name
    followers {
      totalCount
    }
    contributionsCollection {
      totalCommitContributions
      restrictedContributionsCount
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
            weekday
          }
        }
      }
    }
    pullRequests {
      totalCount
    }
    issues {
      totalCount
    }
    repositories(
      first: 100
      after: $after
      ownerAffiliations: OWNER
      isFork: false
      privacy: PUBLIC
      orderBy: { field: UPDATED_AT, direction: DESC }
    ) {
      totalCount
      pageInfo {
        hasNextPage
        endCursor
      }
      nodes {
        name
        stargazerCount
        languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
          edges {
            size
            node {
              name
              color
            }
          }
        }
      }
    }
  }
}
`;

async function graphqlRequest(token, variables) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'profile-svg-cards-fetcher'
    },
    body: JSON.stringify({ query: QUERY, variables })
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`GitHub GraphQL HTTP ${res.status}: ${body}`);
  }

  const json = await res.json();
  if (json.errors?.length) {
    throw new Error(`GitHub GraphQL error: ${json.errors.map((e) => e.message).join('; ')}`);
  }
  return json.data;
}

async function main() {
  const token = process.env.GITHUB_TOKEN?.trim();
  if (!token) {
    console.log('GITHUB_TOKEN is not set — skipping GitHub fetch. Cards using metrics will render sample data.');
    return;
  }

  const config = JSON.parse(await readFile(CONFIG_PATH, 'utf8'));
  const login = config.username;
  if (!login) {
    throw new Error('Missing "username" in profile/config.json');
  }

  let after = null;
  let firstUser = null;
  let stars = 0;
  const langTotals = new Map();

  do {
    const data = await graphqlRequest(token, { login, after });
    const user = data?.user;
    if (!user) {
      throw new Error(`GitHub user "${login}" not found.`);
    }
    if (!firstUser) firstUser = user;

    for (const repo of user.repositories.nodes ?? []) {
      stars += repo.stargazerCount ?? 0;
      for (const edge of repo.languages?.edges ?? []) {
        if (!edge?.node?.name || !edge.size) continue;
        const prev = langTotals.get(edge.node.name) ?? { size: 0, color: edge.node.color ?? null };
        prev.size += edge.size;
        if (!prev.color && edge.node.color) prev.color = edge.node.color;
        langTotals.set(edge.node.name, prev);
      }
    }

    after = user.repositories.pageInfo.hasNextPage ? user.repositories.pageInfo.endCursor : null;
  } while (after);

  const languages = [...langTotals.entries()]
    .map(([name, { size, color }]) => ({ name, size, color }))
    .sort((a, b) => b.size - a.size);

  const cc = firstUser.contributionsCollection;
  const payload = {
    fetchedAt: new Date().toISOString(),
    username: firstUser.login,
    stats: {
      commits: (cc.totalCommitContributions ?? 0) + (cc.restrictedContributionsCount ?? 0),
      prs: firstUser.pullRequests?.totalCount ?? 0,
      issues: firstUser.issues?.totalCount ?? 0,
      stars,
      repos: firstUser.repositories?.totalCount ?? 0,
      followers: firstUser.followers?.totalCount ?? 0
    },
    languages,
    calendar: cc.contributionCalendar
  };

  await mkdir(dirname(OUT_PATH), { recursive: true });
  await writeFile(OUT_PATH, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  console.log(`Saved GitHub data for @${firstUser.login} to profile/data/github.json`);
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
