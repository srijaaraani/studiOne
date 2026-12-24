// The sections studiOne will have. Only Stash has a page so far.
// Change the words here and the cards on the landing page change with them.
// "tone" picks the soft color of the card (see the tones in src/index.css).
export type Tone = 'sage' | 'sky' | 'gold' | 'sand'

export const sections: { name: string; label: string; blurb: string; path: string; ready: boolean; tone: Tone }[] = [
  { name: 'Stash', label: 'Saved links', blurb: 'Links you saved to come back to, grouped into folders.', path: '/stash', ready: true, tone: 'sage' },
  { name: 'Goals', label: 'Small steps', blurb: 'Things you want to work toward, one step at a time.', path: '/goals', ready: false, tone: 'sky' },
  { name: 'Brainstorm', label: 'Loose ideas', blurb: 'Half thoughts and ideas, before they become anything.', path: '/brainstorm', ready: false, tone: 'gold' },
  { name: 'Projects', label: 'Things you make', blurb: 'What you are making, all in one place.', path: '/projects', ready: false, tone: 'sand' },
]
