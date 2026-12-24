// Copied from the emotion classifier README (LoRA fine-tuned DistilBERT).
export const clean = { accuracy: 80.44, f1: 0.767 };

export const noise = [
  { name: 'Truncation', accuracy: 61.08, f1: 0.570, what: 'The last 30 to 50% of the text is removed.', example: '“I feel great today” becomes “I feel”' },
  { name: 'Keyboard noise', accuracy: 66.36, f1: 0.601, what: 'Letters are swapped for neighbouring keys.', example: '“hello” becomes “hwllo”' },
  { name: 'Repeated letters', accuracy: 73.75, f1: 0.672, what: 'Random characters are duplicated.', example: '“great” becomes “greeeat”' },
  { name: 'Typos', accuracy: 74.60, f1: 0.707, what: 'Characters are swapped, inserted or deleted.', example: '“happy” becomes “hpapy”' },
  { name: 'Emoji', accuracy: 79.10, f1: 0.740, what: 'Random emoji are inserted.', example: '“sad day” becomes “sad 🎉 day 💀”' },
  { name: 'Random capitals', accuracy: 80.44, f1: 0.767, what: 'Letters are capitalised at random.', example: '“I am happy” becomes “i AM hApPy”' },
  { name: 'Synonyms', accuracy: 80.44, f1: 0.767, what: 'Words are replaced using WordNet.', example: '“happy” becomes “glad”' },
];
