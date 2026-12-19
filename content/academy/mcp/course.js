// Assembles the MCP course. Spec facts follow MCP 2026-07-28 (current) with the 2025-11-25 era noted where servers still use it.
const COURSE = {
  id: 'mcp',
  title: 'Model Context Protocol',
  short: 'MCP',
  subtitle: 'Servers, clients and the protocol between them',
  tagline: 'Speak MCP on the wire, build servers with tools, resources and prompts, connect them over stdio and HTTP, secure them with OAuth, and ship them to every AI app.',
  level: 'For developers · knows JSON and a terminal · no MCP experience needed',
  // Brand mark: a plug.
  icon: 'M9 2v5 M15 2v5 M6 7h12v4a6 6 0 0 1-12 0z M12 17v5',
  outcomes: [
    'Explain hosts, clients and servers, and write MCP JSON-RPC messages by hand',
    'Discover servers and negotiate versions, in the stateless 2026-07-28 spec and the older initialize era',
    'Design tools, resources and prompts, and write a server\'s dispatcher and its SDK version',
    'Call servers over stdio and Streamable HTTP with the right headers, progress and cancellation',
    'Handle elicitation and long tasks, secure remote servers with OAuth, and spot tool poisoning and injection',
    'Configure Claude Code with the right scopes, then debug, smoke-test and ship a server'
  ],
  glossary: GLOSSARY,
  commands: COMMANDS,
  modules: [MC1, MC2, MC3, MC4]
};
