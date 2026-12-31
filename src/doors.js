// Chat apps preview a link by its page and never see what's after the #. So each case and tool has a small page
// of its own, with its own title and picture, that opens the real one.
import { site } from './brand.js';
import { known, read } from './link.js';

const door = (title, summary, alt) => ({ title, summary, alt });
export const doors = {
  orders: door('The new checkout lost 1,900 orders. What would you do?',
    'The first one-tap test lost. Find the step where they went, then make the call.',
    'A dark record cover with orange, pink and yellow sound waves.'),
  wait: door('One-tap won here too. Would you ship it now, or wait?',
    'Another shop, another win, and its returns are slow. The call is yours.',
    'A pale blue record cover with a cloud and rain.'),
  winners: door('14 tests won this year. How much did they really add?',
    'The board wants one number for the whole year. The call is yours.',
    'A pink record cover with three turning wheels.'),
  cod: door('Cash on delivery won 43% more orders. Would you keep it?',
    'One parcel in four is refused at the door. The call is yours.',
    'A blue record cover with an orange bus under a yellow moon.'),
  analyst: door('The AI analyst says to ship it. Would you?',
    'More payments went through, the result is significant and the meeting’s at four. The call is yours.',
    'A record cover with wide orange, rust and black arcs.'),
  check: door('Would you ship this A/B test?',
    'See how many returns, refunds or cancellations the win can afford, then make the call.',
    'A slip of paper with the answer for an example test.'),
  rule: door('Is 95% confidence the right bar for your team?',
    'Try your team’s rule for shipping on 200,000 simulated tests, and see how much of the profit it keeps.',
    'Three rules for shipping and the share of the profit each one keeps.'),
  team: door('Vote before you talk.',
    'Everyone makes the call alone. Then your team opens the votes together.',
    'Sealed votes from four people.'),
};

// Copies of this project don't all have those pages, so only the published one links to them.
export function linkTo(hash) {
  const here = location.protocol === 'file:' ? site : location.origin + location.pathname;
  const [page, id] = hash.slice(1).split('/');
  const name = page === 'vote' ? (known(id) ? id : 'team') : page in doors ? page : read(page).id;
  return here + (here === site && name in doors ? name + '/' : '') + hash;
}
