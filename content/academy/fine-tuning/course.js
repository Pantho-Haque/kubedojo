// Assembles the "train your own model" course. A case study of one real project: hittable-0.8b (Qwen3.5-0.8B, LoRA with MLX, GGUF, llama.cpp).
const COURSE = {
  id: 'fine-tuning',
  title: 'Train Your Own Model',
  short: 'Fine-tuning',
  subtitle: 'From a free base model to your own better version',
  tagline: 'Start from zero with one real project: open a model\'s files, send it a request, test it fairly, teach it with examples on a laptop, and make each version better than the last.',
  level: 'Complete beginner · no maths or AI knowledge needed',
  // Brand mark: rising bars, one version after another.
  icon: 'M4 20v-5 M10 20v-9 M16 20V7 M22 20V3',
  outcomes: [
    'Explain how a model writes an answer, one token at a time',
    'Open a model\'s files and say what each one does',
    'Send a request to a local model and read every part of the reply',
    'Write an exam, grade it with code, and tell progress from luck',
    'Write training examples and fine-tune with LoRA on a laptop',
    'Package a version, compare it with the last one and plan the next'
  ],
  glossary: GLOSSARY,
  commands: COMMANDS,
  modules: [M1, M2, M3, M4]
};
