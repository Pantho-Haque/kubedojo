// Assembles the Kubernetes security course. Facts follow Kubernetes v1.38 (released 2026-12-16; labs checked against kubectl 1.36 and an API server 1.37 on kind), cosign v3.1.7, December 2026.
const COURSE = {
  id: 'k8s-security',
  title: 'Kubernetes security',
  short: 'K8s security',
  subtitle: 'Identity, admission, network, secrets and the supply chain',
  tagline: 'Walk an attacker through the 4Cs, then close each door: authentication, RBAC and its escalation paths, Pod Security and CEL policies, securityContext, NetworkPolicy, Secrets, signed images, audit logs and runtime rules.',
  level: 'For developers and platform engineers · knows kubectl and Pods · no security background needed',
  // Brand mark: a shield with a check.
  icon: 'M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z M9 12l2 2 4-4',
  outcomes: [
    'Describe the 4Cs threat model and say which control stops an attacker at each layer',
    'Authenticate with certificates and short-lived ServiceAccount tokens, and write least-privilege RBAC that you prove with kubectl auth can-i',
    'Spot the escalate, bind, impersonate and create-pods paths to cluster-admin',
    'Enforce Pod Security levels, write ValidatingAdmissionPolicy rules in CEL, and harden every container with a securityContext',
    'Lock traffic down with default-deny NetworkPolicy, and avoid the AND/OR selector trap',
    'Protect Secrets with RBAC, encryption at rest and KMS v2, and pin, sign and verify images with digests, cosign and SBOMs',
    'Write an audit policy, tune a Falco-style runtime rule and run a production checklist'
  ],
  glossary: GLOSSARY,
  commands: COMMANDS,
  modules: [KS1, KS2, KS3, KS4]
};
