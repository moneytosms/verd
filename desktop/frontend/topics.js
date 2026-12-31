// What Codeforces topics mean, said the way you would to a friend. It names the idea, not the answer.
export const meanings = {
  '2-sat':'Many yes or no choices, each rule linking two of them.',
  'binary search':'Guess an answer, check whether it is too big or too small, and halve the range.',
  'bitmasks':'A small set stored as the bits of one number.',
  'brute force':'Try possibilities outright, as far as the limits allow.',
  'chinese remainder theorem':'Find a number from its remainders.',
  'combinatorics':'Count the ways without listing them.',
  'constructive algorithms':'Build any answer that fits the rules. Look for a pattern in small cases.',
  'data structures':'Keep the data in a form that answers each question fast, such as a set, heap or tree.',
  'dfs and similar':'Walk through a graph or grid, going from each place to its neighbours.',
  'divide and conquer':'Split it in halves, solve each, then combine.',
  'dp':'Dynamic programming: solve small versions first and reuse their answers.',
  'dsu':'Keep track of which things belong to the same group as groups merge.',
  'expression parsing':'Read a formula or nested text piece by piece.',
  'fft':'Multiply very long polynomials or numbers quickly.',
  'flows':'Push as much as possible through a network of limits.',
  'games':'Two players, both playing perfectly. Work out who wins from the last move back.',
  'geometry':'Points, lines, angles and areas.',
  'graph matchings':'Pair things up so that nobody is used twice.',
  'graphs':'Things and the links between them.',
  'greedy':'Take the best-looking choice at each step, when you can see it never hurts later.',
  'hashing':'Compare long things by a short number made from each.',
  'implementation':'No trick: do carefully what the statement says.',
  'interactive':'Your program asks the judge questions and reads the replies.',
  'math':'A formula or an observation about numbers does most of the work.',
  'matrices':'Tables of numbers, often multiplied to skip many steps at once.',
  'meet-in-the-middle':'Try everything on each half, then match the halves.',
  'number theory':'Divisors, primes and remainders.',
  'probabilities':'Chances and average outcomes.',
  'schedules':'Decide what to do when.',
  'shortest paths':'The cheapest way from one place to another.',
  'sortings':'Put things in order first; then it gets easy.',
  'string suffix structures':'Fast questions about every part of a text.',
  'strings':'Work with text, letter by letter.',
  'ternary search':'Find the top of a hill, or the bottom of a valley, by narrowing the range.',
  'trees':'A graph with no loops: one path between any two places.',
  'two pointers':'Two positions moving along the data, so you never go back to the start.'
};

// What interviews and contests ask most, roughly in the order to learn them.
// How a solution on the topic is usually built: a second push, once the name is known.
export const recipes = {
  'strings':'Ask what you must know about each letter: how often it occurs, what stands next to it, or where it was last seen. One pass and a small table by letter is often all.',
  'sortings':'Sort by the thing that makes the choice easy, then go through once and compare neighbours. Carry the original position along if you need it at the end.',
  'greedy':'Find the choice that is safe to make first: the smallest, the one that ends soonest, the one with the most to lose. Test the rule on two items: if swapping them never helps, it holds.',
  'two pointers':'Let the right end move on one step at a time. While the window breaks the rule, move the left end up. Keep what you know about the window as you go, instead of adding it up anew.',
  'binary search':'Two ways in. Either the data is sorted and you look for a place in it, or the answer itself is a number: then ask "would x be enough?" If yes for x means yes for everything larger, halve the range.',
  'data structures':'Write down which question you ask again and again. Smallest so far: a heap. Seen before: a set or dictionary. Last one still open: a stack. Sum of a range: running totals.',
  'dfs and similar':'Say what a place is and which places are next to it. Start from one not yet visited, mark everything you reach, and count how often you had to start.',
  'graphs':'Draw the sample. Then ask: is it about what hangs together, about the shortest way, or about an order? The first two are a search from a start, the last goes by how many arrows point in.',
  'trees':'Assume each child already knows its answer. What does the parent need from them? Write that down as one function that returns it, and work from the leaves up.',
  'dp':'Finish the sentence "best result using only the first i things is...". Then look at the last thing: used or not. What is left is a smaller question of the same kind.',
  'math':'Work out the answer for small numbers by hand, in a row, and look for the pattern. Remainders and what a sum has to be even or odd often settle it.'
};
export const core = ['implementation','strings','sortings','greedy','two pointers','binary search','math','data structures','dfs and similar','graphs','trees','dp'];
