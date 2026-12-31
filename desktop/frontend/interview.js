import {load, save} from './ui.js';
// The questions interviewers ask, as they exist on CSES: topic by topic, easier ones first.
// Each is [task, the well-known question it is close to, hints separated by |]. A problem
// belongs to one topic, so a tick means that topic and nothing else.
const track = [
  ['Arrays','implementation',2,[
    [1083,'Missing Number','You know every number that should be there. What would they add up to if none were missing?|Add up what you were given and compare the two totals.'],
    [1094,'Minimum Moves','Walk from left to right. A number may never be smaller than the one before it.|When it is smaller, how many moves bring it up to the one before? Remember that it has then changed.|The total can be far larger than two billion.'],
    [1643,'Maximum Subarray','Fix where the piece ends. What is the best sum of a piece that ends exactly there?|Either it carries on the best piece that ended one place earlier, or it starts afresh here. When is starting afresh better?|Every number may be negative, and you must still take at least one. What should your best start as?'],
    [2183,'Patching Array','Sort the coins. Suppose you can already make every sum from 1 up to s. What happens when the next coin arrives?|If the next coin is at most s + 1, everything up to s plus that coin can be made. If it is larger, which sum stays out of reach?']]],
  ['Strings','strings',2,[
    [1069,'Consecutive Characters','Go through the letters and remember how long the current run is.|What happens to the run when the letter differs from the one before? And when do you compare it with the best?'],
    [1755,'Longest Palindrome from letters','Only the number of times each letter occurs matters. In a palindrome, which letters may occur an odd number of times?|If two letters or more are odd, it cannot be done. Otherwise build one half. What goes in the middle, and what comes after?'],
    [1753,'Find the Index of the First Occurrence','Trying every start and comparing letter by letter can take 10^12 steps. What do you learn from a comparison that failed halfway?|Join the pattern, a letter that never occurs, and the text. For each place, find the length of the longest start of the joined text that also ends there (the prefix function of KMP).|A match ends wherever that length equals the length of the pattern.'],
    [1111,'Longest Palindromic Substring','A palindrome has a middle: a letter, or the gap between two. Growing around every middle is right but too slow for a million letters.|Palindromes inside a palindrome are mirrored. So the answer for a middle on the right side tells you a safe start for its mirror image. That is Manacher’s algorithm.']]],
  ['Hash maps and prefix sums','data structures',2,[
    [1621,'Contains Duplicate','You only need to know which values you have met, not how often.|Which container throws duplicates away by itself? Sorting and counting the changes works as well.'],
    [1640,'Two Sum','For each number, exactly one other value completes the pair. Which?|Have you met that value already? Keep what you have seen in a map from value to position.|Look the partner up before you store the current number, or a number may pair with itself.'],
    [1661,'Subarray Sum Equals K','The sum of a piece is the total up to its end minus the total before its start.|So for each end you need the number of earlier totals equal to the current total minus x.|Count the totals in a map as you go. The empty start, with total 0, counts once.']]],
  ['Two pointers and sliding window','two pointers',2,[
    [1084,'Assign Cookies','Sort both lists. Look at the smallest applicant and the smallest apartment.|There are three cases: too small, too large, or fits. In each, exactly one or both of them are finished with. Which?'],
    [1090,'Boats to Save People','Sort by weight. Who is the hardest to place?|Try the heaviest child with the lightest. If even that is too much, the heaviest rides alone. Otherwise both go.|Move one pointer from each end and count the gondolas.'],
    [1660,'Minimum Size Subarray Sum','All numbers are positive. So when the right end moves on, the sum only grows, and when the left end does, it only shrinks.|Grow until the sum is too large, then shrink until it is not. When do you count one?'],
    [1141,'Longest Substring Without Repeating Characters','Keep a stretch with no song twice, and let its right end move forward one song at a time.|When the new song is already inside, how far must the left end jump?|Remember where each song was last heard. The left end never moves back.'],
    [1641,'3Sum','Fix one of the three numbers. What is left is finding two values with a known sum.|Sort first, keeping the original positions. Then two pointers from both ends find the pair in one pass.|That is n passes over n numbers, which is fine for 5,000.']]],
  ['Binary search','binary search',1,[
    [1091,'Search Insert Position','Each customer takes the most expensive ticket that is not above their limit. In a sorted list that is one binary search.|The ticket is gone afterwards. You need a sorted container that can remove, such as multiset, or a trick to skip sold tickets.|For the trick: let every sold ticket point to the next cheaper one, and shorten the chain whenever you follow it.'],
    [1620,'Koko Eating Bananas','Turn the question round: given a time T, how many products are ready?|More time never means fewer products. So you can search for the smallest T that is enough.|Machine k makes T divided by k products, rounded down. How large can the answer get?'],
    [1085,'Split Array Largest Sum','Suppose no part may have a sum above S. How few parts can you manage with?|Take numbers greedily until the next would go over S, then start a new part. With a larger S you never need more parts.|Search for the smallest S. It can never be below the largest single number.']]],
  ['Intervals and greedy','greedy',2,[
    [1619,'Meeting Rooms II, the count only','Only arrivals and departures change the number of guests.|Put all of those moments in order: plus one for an arrival, minus one for a departure. What is the highest the running total gets?'],
    [1629,'Non-overlapping Intervals','You want to see as many films as possible. Which film should be your first: the one that starts first, the shortest, or the one that ends first?|Sort by the end. Take a film whenever it starts no earlier than your last one ended.'],
    [1164,'Meeting Rooms II','Handle the guests by day of arrival. Which rooms could a guest take over?|You only need to look at the room that becomes free first. A heap ordered by departure gives it at once.|If that room is still taken on the arrival day, open a new one. Answers go out in the order of the input.'],
    [1630,'Maximum Earnings with deadlines','The deadlines always enter the total in the same way, whatever the order. What does the order change?|Only the finishing times matter, and their sum is smallest when you do what first?']]],
  ['Stacks and heaps','data structures',1,[
    [1645,'Next Greater Element','Walk from left to right. Which earlier values can still be somebody’s answer?|If a later value is smaller or equal, the earlier larger one will never be needed again. Throw it away.|What remains is a stack that grows towards the top. The top, after throwing away, is the answer.'],
    [1142,'Largest Rectangle in Histogram','The best rectangle is as high as one of its boards. For each board, how far can it stretch left and right?|It stops at the first lower board on each side. Finding those is the problem of the nearest smaller value.|One stack of rising heights finds both sides in a single pass.'],
    [1076,'Find Median from Data Stream','Split the window into a lower and an upper half. The median sits at the border.|Two heaps or two ordered sets keep the halves. After each step, move one element across if the sizes are off.|What leaves the window has to be found again. Store values together with their positions.']]],
  ['Backtracking','brute force',2,[
    [1622,'Permutations II','Pick a first letter, then do the same with the letters that are left.|Equal letters give equal strings. If you count the letters and choose among the different ones, no duplicates arise.|Going through the letters in order gives the output in order.'],
    [1623,'Partition into two groups','There are at most 20 apples, and each goes left or right. How many ways is that?|Try both for each apple, one after another, and carry the difference along. At the end, take its size.'],
    [2205,'Gray Code','Suppose you have the list for n - 1 bits. How do you get twice as many, one bit longer?|Put 0 before all of them. Then put 1 before all of them, but in which order, so that the seam changes only one bit?'],
    [1624,'N-Queens','Every row gets exactly one queen. Go row by row and try each column.|A column and two diagonals must be free. On one diagonal row + column stays the same. What stays the same on the other?|Reserved squares block only the queen herself, not her lines.']]],
  ['Graphs and grids','graphs',2,[
    [1192,'Number of Islands','Start on a floor square nobody has visited. Which squares belong to the same room?|Mark all you can reach from it, and count how many times you have to start.|A thousand by a thousand squares is too deep for recursion in many languages. Use your own stack or a queue.'],
    [1666,'Number of Provinces','Which cities can already reach each other? Find those groups first.|With k groups you need k - 1 roads. One city from each group is enough to tie them together.'],
    [1193,'Shortest Path in Binary Matrix','You want the shortest way, and every step costs the same. Which search visits squares in order of distance?|To print the way, remember for each square from which direction you came, and walk back from B.'],
    [1668,'Is Graph Bipartite?','Put one pupil in team 1. What does that force for all their friends?|Spread the teams along the friendships. When does it become impossible?|There may be several separate groups. Start again in each.'],
    [1679,'Course Schedule II','Which courses can be taken right now? Those with nothing before them.|Take one and cross it off. Which courses have become free? Keep the number of open requirements for each.|If you run out of free courses before all are done, what does that mean?'],
    [1671,'Network Delay Time','Roads have different lengths, so counting steps is not enough. Of all cities you can reach, which distance is certain?|The nearest one: no detour can make it shorter. Take it from a heap and improve its neighbours.|A city can be in the heap more than once. Skip it if you have already dealt with it at a shorter distance.']]],
  ['Trees','trees',1,[
    [1674,'Subtree sizes','How many people work under somebody, if you already know it for each of their direct reports?|So the reports have to be finished first. Work from the leaves up.|Everybody’s boss has a smaller number than they do. That gives you an order without recursion.'],
    [1131,'Diameter of Binary Tree','The longest way has a highest point. What does it look like seen from there?|For every node, take the two deepest branches below it and add them.|Or walk to the farthest node from anywhere, and from that one to the farthest again.'],
    [1688,'Lowest Common Ancestor','Bring both workers to the same level first, then climb together until you meet.|One step at a time is too slow for many questions. If you know the boss 1, 2, 4, 8, ... levels up, how many jumps does any climb take?']]],
  ['Dynamic programming','dp',3,[
    [1633,'Climbing Stairs','What was the last throw? It was 1 to 6, and before it you had a smaller sum.|So the number of ways for n is a sum of six earlier answers. What is the answer for 0?'],
    [1634,'Coin Change','Suppose the last coin you add is c. How many coins did the rest need?|Try every coin as the last one, and take the best. Work up from sum 0.|Some sums cannot be made. Give them a value that never wins.'],
    [1638,'Unique Paths II','You reach a square from above or from the left, and from nowhere else.|So its count is the sum of those two. What is the count of a square with a trap?'],
    [1635,'Combination Sum IV','Here 2 + 3 and 3 + 2 are different ways. Think about which coin comes last.|For each sum, add up the ways of the sum without the last coin, over all coins.'],
    [1636,'Coin Change II','Here 2 + 3 and 3 + 2 are the same way. How do you make sure that each is counted once?|Fix the order of the coins: use up the first kind, then the second. Which of the two loops goes outside?'],
    [1145,'Longest Increasing Subsequence','For each length, remember the smallest value such a sequence can end with. Why the smallest?|Those values always rise with the length. So where a new number belongs can be found by binary search.'],
    [1158,'0/1 Knapsack','For every book there are two choices. What remains to be decided after each?|Keep the most pages for every amount of money. A book improves an amount x through x minus its price.|Each book can be bought once. In which direction do you go through the amounts?'],
    [1639,'Edit Distance','Look only at the last letters of both words. If they are equal, what is left?|If not, there are three things to try: add, remove or replace. Each leaves a smaller pair of words.|Fill a table by the lengths of both beginnings. What is in the first row and column?']]]
];
const byId = new Map(track.flatMap(([topic,,easy,list]) => list.map(([task,like,text],i) => ['cses:' + task,{topic,like,easy:i < easy,steps:text.split('|')}])));
export const classic = id => byId.get(id);
export const topics = track.map(([name,tag,,list]) => ({name,tag,ids:list.map(([task]) => 'cses:' + task)}));
// What a problem took before it passed: runs that failed, and whether a hint was opened.
export const effort = () => load('effort',{});
export function took(id, what) {
  if (id === '0First' || load('passed',{})[id]) return;
  const all = effort(), own = all[id] || {};
  save('effort',{...all,[id]:what === 'hint' ? {...own,hint:1} : {...own,bad:(own.bad || 0) + 1}});
}
