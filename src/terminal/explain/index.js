// The terminal's line explainer, loaded on the first click (terminal.js imports it lazily). The order matters: a tool's own knowledge is
// tried before the shell's, which matches any command name, and `common` is tried last for every command.
import { explainWith } from './core.js';
import kubectl from './tools/kubectl.js';
import docker from './tools/docker.js';
import cluster from './tools/cluster.js';
import git from './tools/git.js';
import helm from './tools/helm.js';
import terraform from './tools/terraform.js';
import gitops from './tools/gitops.js';
import postgres from './tools/postgres.js';
import observability from './tools/observability.js';
import mcp from './tools/mcp.js';
import claude from './tools/claude.js';
import n8n from './tools/n8n.js';
import aiml from './tools/aiml.js';
import go from './tools/go.js';
import lab from './tools/lab.js';
import shell from './tools/shell.js';
import common from './tools/common.js';

export const TOOLS = [kubectl, docker, cluster, git, helm, terraform, gitops, postgres, observability, mcp, claude, n8n, aiml, go, lab, shell, common];
export const explain = ctx => explainWith(TOOLS, ctx);
export { md, esc } from './core.js';
