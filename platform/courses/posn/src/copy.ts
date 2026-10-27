// All player text, English and Thai. Lesson-specific text lives in the lesson data (lessons/*.ts).
import type { GridAnswer, Locale, Misprint, PlayerCopyKey, TraceLesson } from './types.ts';

// {name} placeholders are filled by fill() in trace-core.ts; {learner} is the learner's display name (see Prose). Code tokens stay Latin and are wrapped in
// <code translate="no"> by the components, never translated.
export const traceCopy = {
  en: {
    steps: ['Predict', 'Try', 'Fix', 'Explain', 'Done'], stepsLabel: 'Lesson steps', stepOf: 'Step {n} of 5 · {name}', notNeeded: 'not needed',
    predictTitle: 'Predict first', pass: 'Yes, first try', more: 'I’ll need another go', unsure: 'Not sure yet',
    predictHelp: 'Choose before your first hand-in. It locks then.', predictLocked: 'Saved for your first hand-in.',
    predictSaved: 'Saved for your first hand-in: “{choice}”.', predictNone: 'No prediction this time.', predictLockedLine: 'Your guess: “{choice}” · Locked in', seeRecap: 'See the recap below',
    nudge: 'Predict first? It takes one tap.', nudgeChoose: 'Choose now', nudgeSkip: 'Hand in anyway',
    sheet: 'Practice sheet · based on the {paper} · question {number} of {questions}', point: '{n} point', points: '{n} points',
    instruction: 'Practise this written question by hand, like the real test. Trace it in the working space (or on your own paper), then write exactly what the program prints in the answer box.',
    skipToAnswer: 'Skip to the answer box', codeLabel: 'The program, as printed on the paper', line: 'line {n}', currentLine: 'current line',
    workingTitle: 'Working space', workingHelp: 'Optional, like the spare space on the paper. Each column is one line of the loop, in the order the lines run. Write the value that line leaves in its box.',
    workingCaption: 'Working space: one row for each round of the loop', round: 'Round {n}', example: 'example', given: '(given)',
    roundStart: 'at the start of the round', writes: 'writes {var}', watchExample: 'Watch round 1 (free)',
    addRound: 'Add a round', removeRound: 'Remove the last round', maxRounds: 'The sheet has room for {n} rounds.',
    answerTitle: 'Final answer', answerStory: 'The keeper’s scroll', answerLabel: 'What does the program print?', answerHelp: 'Write exactly what it prints: every number and space, one line for each printed line.',
    showSpaces: 'Show spaces', checkerReads: 'The checker reads:',
    markSummary: 'How it’s marked: {points}',
    markScheme: '{points} when every printed line is exactly right. Spaces at the start or end of each line don’t count (our practice rule). Like the real paper, only the answer box is marked; the working space is for you.',
    markSchemeExact: '{points} when every printed line is exactly right. In this question the spaces at the start of each line count; spaces at the end of each line don’t (our practice rule). Like the real paper, only the answer box is marked; the working space is for you.',
    handIn: 'Hand in my answer', handingIn: 'Sending…', writeFirst: 'Write your answer in the answer box first.', changedSince: 'Changed since you handed in',
    saveError: 'Your answer was checked, but the result could not be saved. Hand in again to retry.',
    resultTitle: 'Hand-in {n}:', notYet: 'Not yet: the program prints something different.', exact: 'Exactly right!', score: '{got} of {points}',
    yourAnswer: 'Your answer:', yourAnswerSpaces: 'Your answer (each · is one space):', emptyAnswer: '(empty)', right: 'right', notYetShort: 'not yet',
    checkLine: 'Line {n} of the output is exactly right', checkCount: 'No missing or extra lines',
    diffTitle: 'Where your paper and the computer first differ',
    diffWrong: 'Round {round}, column “{column}”: your paper says {mine}. The replay stops just before line {line}.',
    diffEmpty: 'Round {round}, column “{column}” is empty on your paper. The replay stops just before line {line}.',
    diffMissing: 'Your paper has {rows} rounds. The replay stops after your last round, just before line {line}. What happens next?',
    diffExtra: 'Your paper has a round the computer never runs (round {round}). Look again at the check on line {line}.',
    diffOutput: 'Your working space matches the computer. Now check your answer: is it exactly what line {line} prints?',
    diffBlank: 'Your working space is empty after the example. Fill it in round by round and hand in again: the replay then stops where your paper and the computer first differ.',
    pauseRule: 'The replay only shows what is already on your paper. It stops where your paper and the computer first differ.',
    diffUnlock: 'Show where my paper first differs — uses hint 1', diffCost: 'This uses hint 1: you keep your XP but lose the +20 no-hint bonus.',
    watchToThere: 'Watch up to there', goToBox: 'Go to this box', fixAgain: 'Fix your paper, then hand in again. Your working space and answer are kept.',
    hintsTitle: 'Hints', hintsUsed: '{n} of 2 used', revealHint: 'Reveal hint {n} of 2', hintCost: 'Hints keep your XP but skip the +20 no-hint bonus.',
    // Next to Reveal hint 2 in a lesson whose hint 2 has math: it is the full solution (the Owner, 3 Oct 11:41: keep the
    // star, add a note).
    hint2Full: 'Hint 2 shows the full solution, answer included.',
    watchRound: 'Watch up to the end of round {round}', showAnswer: 'Show one answer', showAnswerLocked: 'Show one answer opens after both hints.',
    confirmAnswer: 'Open the worked answer? You still write and hand in your own answer, but the no-hint bonus is gone for this lesson and passing it now earns half its practice points.',
    // A practice round after a pass whose answer was shown first (the Owner, 5 Oct 14:24): passing it without the answer
    // brings the full practice points back; the confirm says what opening it costs then, and the passed round says so.
    confirmAnswerRetry: 'Open the worked answer? Then this lesson stays at half its practice points. Practise again and pass without the answer to get the full points back.',
    cleanRetry: 'Full practice points are back',
    confirmYes: 'Open it', confirmNo: 'Not now', workedTitle: 'Worked answer', computerTable: 'The computer’s table',
    // Pattern strips (Owner, 8 Oct): one bar per pass for a long loop, and the rule its values follow so far.
    patternsTitle: 'The computer’s rows as bars', patternsHelp: 'One bar per row of the table: the bigger the value, the taller the bar. Each rule is read from the whole loop.',
    patternsHelpWorking: 'One bar per row of the table: the bigger the value, the taller the bar. The rules are named once the answer is right or shown.',
    patternBars: '{var}, pass by pass',
    stripVarLine: '{var} (line {n})', stripVarLoopEnd: '{var} (when the loop on line {n} ends)', stripPrints: 'Line {n}’s output',
    patternAddsBefore: '{var} adds the {other} of the pass before, each pass.',
    patternSame: '{var} stays {value}.', patternUp: '{var} goes up by {by} each pass.', patternDown: '{var} goes down by {by} each pass.',
    patternAdds: '{var} adds the {other} of the same pass, each pass.', patternGrowing: '{var} changes by {first}, then {second}, then {third}: each change is {change} more than the last.',
    patternGrowingLess: '{var} changes by {first}, then {second}, then {third}: each change is {change} less than the last.',
    patternTimes: '{var} is multiplied by {by} each pass.', patternCycle: '{var} repeats every {period} passes: {values}.',
    patternLettersUp: '{var} moves forward in the alphabet by {by} each pass.', patternLettersDown: '{var} moves back in the alphabet by {by} each pass.',
    patternSameWithin: '{var} stays the same inside each pass of the outer loop.',
    patternWithin: 'Inside each pass of the outer loop: {rule}', patternStrip: 'The values of {var}, pass by pass',
    // Crack the pattern (Owner, 9 Oct 05:17 and 05:25): the learner's own rows as bars, on the lesson itself.
    stageTitle: 'What the code does',
    stageHelp: 'Tap any box in the table: its line lights up here and works with your numbers.',
    stageGets: '{var} gets',
    stagePrints: 'prints',
    stageFits: 'Fits the code',
    // Garden v3 coaching (v3 plan §2.2): the coach line names the box and the round, never a value; the first-visit tour.
    gardenCoach: 'Fill {var} in {round}', gardenTour: 'Every box you fill in the table plants this garden.', gardenTourSkip: 'Esc or tap to skip',
    stageLook: 'Look again',
    stageLookWhy: 'Work {where} out again with the numbers above.',
    stageNoCheck: 'Work this one out from the code.', softSaved: 'Saved, keep going! This one is checked when you hand in.', softPattern: 'Fits your own pattern! It is checked when you hand in.',
    stageGiven: 'Given in the example.',
    stageVars: 'The variables now',
    stageCheck: 'Check on {unit}:',
    stageTrue: 'true, so {round} runs.',
    stageFalse: 'false, so the loop ends.',
    stageBox: 'the box decides how many rounds run.',
    stageBlock: 'block {id}',
    stageAtStart: 'at the start of {round}',
    stageAtEnd: 'when {round} ends',
    stageAtExit: 'when the inner loop ends',
    stageFrom: 'from {where}',
    stageCheckEnd: 'At the end of {round}, the check on {unit}:',
    stageNextTrue: 'true, so the next row keeps the same {outer}.',
    stageNextFalse: 'false, so {outer} moves on and {var} starts again.',
    stageClear: 'Clear',
    stageGame: 'Game',
    stageViews: 'How to show it',
    gameTitle: 'Game view',
    gameRound: 'ROUND',
    gameIdle: 'Write the value in the table.',
    // A20 verb legend (v2 plan 10.4): the game line before the child writes anything in this lesson.
    gameLegend: 'Tap any box · Type your value · Run my answers to check.',
    // A19 state in words over the game (only the child's own written rounds are counted).
    hudWriting: 'Writing', hudRunning: 'Running', hudExample: 'Example', hudWritten: '{n} written',
    gameBox: 'the box decides',
    gameTrack: 'Your rounds', sceneNext: 'The next round', sceneEarlier: 'Earlier rounds',
    jumpTitle: 'Jump to any far round',
    jumpHelp: 'Pick one box and any far round. The rule in your rows gives its value without writing every row.', jumpNeedRows: 'Write at least three rounds in the table first. Then pick any far round here, and the rule in your rows gives its value.', jumpNoColumns: 'This question has no value that changes round by round, so there is no far round to jump to.', jumpWriteNext: 'Write the next round', jumpBackToTable: 'Back to my table',
    crackEmptyState: 'Write two or three rows in the table first, then this card opens.', crackGoTable: 'Go to the table', sheetClose: 'Close',
    runSaved: 'Your values played in order. Boxes that say saved are checked when you send your answer.',
    runMine: 'Run my answers', runStop: 'Stop', runGoing: 'Running: {where}', runLook: 'Hmm, look again: {where}.', runAllFit: 'Every value you wrote so far fits the code.',
    runNothing: 'Write one round in the table first, then run it.', runWhereLine: '{round}, line {n}',
    runLogTab: 'Run log', runLogTitle: 'Run log', runLogEmpty: 'Run your answers to see each step here: the line, your values and what you wrote.', runLogIs: '{name} is {value}', runLogWas: '{name} was {value}',
    runLogWrote: 'you wrote', runLogPrinted: 'you wrote it prints', runLogSaved: 'saved', calcEmptyState: 'Work out your sums here.', calcStart: 'Start the first line',
    hintsEmptyState: 'Stuck? Open the first hint. It gives the idea, not the answer.', resultEmptyState: 'Hand in your answer to see the keeper’s reply.', resultGoAnswer: 'Go to my answer',
    jumpChanges: 'Changes per round (your rows):',
    jumpRound: 'Jump to round',
    jumpColumn: 'Box',
    jumpScratch: 'Start it on the scratch paper',
    jumpValue: '{var} in {round}',
    jumpCheck: 'Check my value',
    jumpRight: 'Right: your value fits the code in {round}.', jumpRightTitle: 'You landed on it!', jumpTryAgain: 'Try again',
    jumpLook: 'From {from} to {to} is {n} jumps: check how much your rule adds each round.',
    jumpNone: 'This one cannot be checked here: work it out on the scratch paper.',
    jumpCount: 'From {from} to {to} is {n} jumps.',
    jumpNoCheck: 'Work the far round out on the scratch paper; this table cannot check it here.',
    jumpNoRule: 'No steady rule shows in your last rows yet: write one more round, or look again at the changes.',
    jumpRuleUp: '{var} goes up by {d} each round',
    jumpRuleDown: '{var} goes down by {d} each round',
    jumpRuleTwo: 'each {var} is the two before it added',
    jumpRuleGrow: '{var} changes by {e} more each round than the round before',
    jumpRuleTimes: '{var} is multiplied by {r} each round', jumpRuleCycle: '{var} repeats the same {k} changes ({changes}) again and again, so every {k} rounds it moves by {s}',
    jumpSumIs: 'So {round}: {var} = your last value + {k} jumps =',
    jumpTwoHow: 'There is no short sum for this one: keep only the last two {var} and add them, round by round, on the scratch paper.',
    jumpTimesHow: '{var} = {last} × {r}, multiplied {k} times.',
    jumpInTable: 'That round is already in your table.',
    jumpRuleSame: '{var} stays the same each round',
    jumpLetters: 'These values are not numbers: follow the code round by round on the scratch paper.',
    jumpGuessIf: 'Guess, then test:',
    jumpGuessTest: 'Write two more rows to check that the code keeps this rule.',
    jumpLoopStill: 'Does the loop still run in {round}? Put your {var} into the check on {unit}.',
    jumpFix: 'Look again at {round} first: the jump starts from your rows.',
    gameDone: 'Done',
    gameFits: 'Yes! It fits the code.',
    gameLook: 'Hmm, look again.',
    gameWon: 'Your rule reached {round}!',
    gameEnded: 'The loop is over!',
    stageSourceLine: '{unit}, {round}',
    stageSourceStart: 'the start of {round}',
    stageSourceEnd: 'the end of {round}',
    stageLookWhyCopy: '{var} copies the value {from}: look at that box again.',
    stageLookWhyStep: 'Look again at how {var} steps from the row before.',
    stageNextOver: 'false, and with {outer} moving on, {check} is false too: the loop ends.',
    stageSayFits: 'Your value fits the code.',
    stageSayLook: 'Look again at your value.',
    crackLink: 'Too many rows to write? Crack the pattern',
    crackTitle: 'Crack the pattern', toolsTitle: 'Tools', resultTab: 'Result', toolJump: 'Jump ahead', howTo: 'How to answer', predictChange: 'Change', 
    crackWhy: 'Spot what changes from row to row, then use it to reach rows far ahead.',
    crackLead: 'Guess the next bar, then write it.', crackMore: 'More ways to look', crackFound: 'Pattern found!', patternRule: 'The rule',
    crackMine: 'One bar per row, taller for bigger values. Outlined bars are the example rows; filled bars are the rows you wrote.',
    crackHide: 'Hide this card',
    crackShow: 'Show this card',
    crackPick: 'Which column?',
    crackLatest: '{var} in {round}: {value}',
    crackEmpty: 'The changes appear under the bars once this column has values in two rows next to each other.',
    crackNoBars: 'This column holds text, not numbers or single letters, so it has no bars. Pick another column.',
    crackChangeSays: '{change} from {prev}',
    crackTwiceSays: 'change of the change: {change}',
    crackChanges2: 'Show the changes of the changes',
    crackNextLabel: '{round}: not worked out yet. Work it out on your scratch paper.',
    crackPaperFull: 'Scratch paper is full: clear one line to use it.',
    crackCheck: 'Is the check on line {n} still true in {round}? When it is false, the loop ends: there are no more rows.',
    crackAskTitle: 'Look closely',
    crackAsk1: 'Do the bars climb, drop, or stay level?',
    crackAsk2: 'Read the changes under the bars. Are they all the same? Not the same? Then look for the pattern in the changes themselves.',
    crackAsk3: 'Does one column grow by another column’s value? Pick each column and compare.',
    crackAsk4: 'Found it? Use it on your scratch paper to reach rows far ahead. Careful: from {first} to {fifth} is 4 jumps, not 5.',
    crackComputer: 'Every row the computer made',
    crackNextHint: 'Tap ? to work out {round} on your scratch paper.',
    crackSameSays: 'no change from {prev}',
    crackTwiceKey: 'Under each bar: the change from the row before, then (dashed) how much that change changed.',
    crackStrip: 'The values of {var} on your paper, row by row',
    crackCheckOuter: 'When the check on line {n} is false, only the inner loop stops. Then the outer loop on line {m} runs again, so more rows come. The table ends when the check on line {m} is false.',
    crackCheckThen: 'Each loop has its own check (lines {lines}). When one is false, that loop ends and the next loop goes on with the next row. The table ends after the last loop.',
    crackNextTable: 'Tap ? to fill in {round} in the table.',
    crackNextLabelTable: '{round}: fill it in the table.',
    crackFew: 'Write 2 or 3 rows in the table first; then the changes show here.',
    crackRowsOnly: 'Rows are only the passes where {when}.',
    crackCheckEvery: 'The loop’s check on line {n} is tested on every pass, and the table ends when it is false.',
    crackCheckBox: 'The check on line {n} holds the unknown box. The table ends when this check is false, so the box decides how many rows there are.',
    crackChanges2Hide: 'Hide the changes of the changes',
    crackInside: '{inner} inside {outer}',
    crackCheckThenOuter: 'Each loop in the chain runs inside its own outer loop (lines {pairs}). When an inner check is false, its outer loop starts its next pass; when that outer check is false, the next loop goes on with the next row. The table ends after the last loop.',
    crackComputerHelp: 'Your bars are above; below are the computer’s, with each column’s rule read from the whole loop. Did your pattern hold all the way?',
    workedScreen: 'What the program prints:', workedScreenSpaces: 'What the program prints (each · is one space):',
    replayTitle: 'Computer’s turn', watchComputer: 'Watch the computer trace it', replaySource: 'Recorded from this C program compiled with {compiler}. Your browser only replays it.',
    close: 'Close', start: 'Start', back: 'Back one step', next: 'Next step', nextRound: 'Next round', play: 'Play', pause: 'Pause', end: 'End', toPause: 'Go to the pause', showAllLines: 'Show all lines',
    // E7: the button under the check lamp that plays the rest of the running inner loop (jumps.ts).
    finishLoop: 'Finish this loop (line {line})',
    replayLabel: 'Replay', stepN: 'Step {n}', stepNofM: 'Step {n} of {m}', sliderText: 'Step {n}, line {line}, round {round}', beforeStart: 'Nothing has run yet.',
    roundNow: 'Round {round} · {var} = {value}', boxes: 'Memory boxes', noValue: 'no value yet', was: 'was {old}',
    // A char below 32 prints no letter (2566m Q5's ch_print is char 0 until line 12 runs): the box shows its C escape (\0).
    controlChar: 'no letter ({code})',
    loopCheck: 'Loop check', lampTrue: '{filled} is true: round {round} runs', lampFalse: '{filled} is false: the loop ends',
    loopCheckAt: 'Loop check, line {line}', checkAt: 'Check, line {line}',
    // Another loop counts passes, not rounds: "round" is kept for the table's own loop (lampTrue, condTrue).
    lampLoopTrue: '{filled} is true: pass {round} of this loop runs', lampLoopFalse: '{filled} is false: this loop ends',
    lampIfTrue: '{filled} is true: {then}', lampIfFalse: '{filled} is false: {then}', lampIfFalseElse: '{filled} is false: {then}, {else}',
    lampCheckTrue: '{filled} is true', lampCheckFalse: '{filled} is false',
    letterCell: 'letter', quizLetterHelp: "Type the letter, with or without quotes (' ').",
    screen: 'Screen', nothingPrinted: '(nothing printed yet)', drawIt: 'Draw it',
    drawLegend: 'Each square holds one printed character. Squares with dotted edges are spaces; shaded squares were just printed; the square with the thick dashed edge is where the next character goes.',
    yours: 'yours {mine}', firstDifference: 'First difference',
    pausedPaper: 'Paused here: this is where your paper and the computer first differ. Fix it and hand in again.',
    // The handed-in paper has no difference and played to the end (Reason 'match'): the slip is in the answer.
    pausedMatch: 'Your working space matches the computer all the way to the end, so the difference is in your answer. Work it out again from your table, then hand in again.',
    pausedExample: 'The free replay covers the example round. Hint 1 opens more.',
    pausedHint1: 'Hint 1 opens the replay up to here. Hint 2 opens more.',
    pausedHint2: 'Hints open the replay up to here. The rest opens when your answer is right, or with Show one answer.',
    ended: 'The program ends. The screen shows {output}.', pausedAt: 'Paused at step {n}. {sentence}',
    quizTitle: 'Your turn', quizAnswer: 'Your answer for {var}', quizCheck: 'Check', quizShow: 'Show me', quizRight: 'Yes: {value}.',
    paperVsComputer: 'Your paper vs the computer: {same} of {rows} rounds match.', habitsTitle: 'Exam habits',
    // The trap card after a pass (idea 6, trapCard.ts): the trap tile, then the rule tile.
    trapTitle: 'Trap card', trapLabel: 'The trap', trapRuleLabel: 'The rule', trapLine: 'Line {n}',
    // A loop longer than the sheet (2567m Q1: 102 rounds, room for 16) is compared on the rows the sheet holds.
    paperVsComputerPart: 'Your paper vs the computer’s first {rows} rounds: {same} of {rows} match. The loop ran {total} rounds in all.',
    recapTitle: 'Keep this idea', did: 'What you did', changed: 'What you found', bigIdea: 'Big idea', tryAtHome: 'Try at home',
    // The review cards (M6): the example card, the "before a test" switch and the term chips (terms.ts).
    exampleTitle: 'From this question', beforeTest: 'Review before the test', beforeTestOn: 'Showing only the cards to remember. Press “Review before the test” again to see everything.',
    termsTitle: 'Words in this lesson',
    // M6b: the code with its line notes, and the values the program changed (before the loop, after the program).
    codeNotesTitle: 'The code, with notes', valuesTitle: 'What the program changed', valueName: 'Variable',
    // Not the heading's words, and not codeLabel, which the main code view already uses (Relief M6b fix minor 3).
    codeNotesLabel: 'The program, as printed on the paper, with the trap line marked',
    valueBefore: 'Before the loop', valueAfter: 'When the program ends',
    noteTitle: 'A thought worth keeping', practiseAgain: 'Practise again', confirmPractise: 'Clear your working space, scratch paper and answer to practise again? Your XP and progress stay.',
    source: 'Source', loading: 'Opening the practice sheet…', loadError: 'The practice sheet could not open. Reload the page to try again.',
    hintN: 'Hint {n}', confirmPractiseYes: 'Clear and practise', showFewerLines: 'Show fewer lines', stepDone: 'done',
    // The numbered math steps under a hint (TraceLesson.hints[k].math), named for a screen reader.
    mathSteps: 'The math for hint {n}, step by step',
    // E2 sparse cells (TraceColumn.sparse): a line that did not run in a round leaves its box blank.
    didNotRun: 'did not run', sparseCell: 'may be blank', sparseHelp: 'Some boxes in the table may stay blank: when the line of their column does not run in that row, leave them blank or write one dash (-).',
    // A long computer's table in the worked answer (over 40 rows) shows its first and last rows until the learner opens it.
    showAllRows: 'Show all {n} rows', showFewerRows: 'Show fewer rows',
    // E13 exit columns (at: 'exit'): the value when an inner loop's check is false. {code} is the check, as printed.
    exitCell: '{var} when {code} is false, line {n}', exitFalse: 'false', loopEnds: 'when the loop ends', lineEnds: 'loop on line {n} ends',
    // E13 bands (table.outer): the table's loop is false, but only this pass of it ends; the outer loop goes on.
    lampFalseInner: '{filled} is false: the inner loop ends for {outerVar} = {outer}',
    // E15 sequential loops (table.then): the computer's table groups rows by loop ({hl} is the loop's check, as
    // printed); a column for some loops names them ({lines}: "4", "7 or 10"); an at: 'end' column (roundEnd).
    loopBand: 'The loop on line {line}, while {hl}', loopOnly: 'loop on line {lines} only', notThisLoop: 'not in this loop',
    roundEnd: 'at the end of the round',
    // E16 sets answers (TraceLesson.answer): one box per part; {name} is the part as printed ("4.1 A ∩ B"), {set} a set
    // as the checker reads it ("{G, L, V}"). An at: 'out' column holds what its line prints.
    answerLabelSets: 'Write each set',
    answerHelpSets: 'Write the characters of each set, separated by spaces or commas; the { } are optional. Write {} for a set with nothing in it. The order and repeated characters don’t count.',
    setReads: 'read as {set}', checkPart: '{name} is exactly right', checkPartNumbered: '{label} {expr} is exactly right', workedSets: 'Each set, from what the program prints:',
    markSchemeSets: '{points} when every set is exactly right: the same characters, in any order. Like the real paper, only the answer box is marked; the working space is for you.',
    linePrints: 'line {n} prints', printsCell: 'prints',
    // E17 a box in the code (TraceLesson.blank): what a screen reader calls it, and number answers (the box's value or
    // the sum of the numbers a line prints). The replay stops early enough never to give the box away (box.ts boxStop);
    // these texts say why without saying where the box decides (Relief's 22:29 P2), and an extra row (diffBoxExtra)
    // without its number.
    box: 'the box', answerLabelBox: 'What value goes in the box?', answerLabelSum: 'What is the sum?',
    answerHelpNumber: 'Write one whole number, in digits.',
    checkBox: 'The value in the box is right', checkSum: 'The sum of the numbers line {n} prints is right',
    markSchemeNumber: '{points} when the number is exactly right. Like the real paper, only the answer box is marked; the working space is for you.',
    diffBox: 'Your working space matches the computer up to here. The replay goes no further, so that it never gives away the value in the box. Use your table to work out the box.',
    // The box's stop comes at or before the last round's start (2567m Q4's last round; an inner loop's bound, 2567m Q8):
    // the rounds after it are not compared (trace-core boxLeavesRows; Relief's 08:28 and 10:04 P3s). Only a stop before
    // the last round starts (2567m Q8) stops the replay before anything the box changes (boxBeforeLastRow).
    diffBoxEarly: 'Your working space matches the computer up to here; the rounds after it are not compared. The replay goes no further, so that it never gives away the value in the box. Use your table to work out the box.',
    pausedBoxEarly: 'Paused early, before anything the box changes, so that the replay never gives away the value in the box. Work it out from your table, then hand in your answer.',
    // The paper's stop comes before its difference, ahead of a step outside every row that changes a guard's value
    // (2565 Q3's and 2566e Q6's line 12: Pause early). Relief's 01:40 P3.
    pausedEarly: 'Paused before the difference: the steps from here change values your paper does not show yet, so the replay goes no further. Fix your paper and hand in again.',
    pauseRuleEarly: 'The replay only shows what is already on your paper, so here it stops early: the steps before the difference change values your paper does not show.',
    // A stop inside a round or before it starts: a printed value written at the end of the round before (2567m Q5,
    // 2562 Q3), or a value written before the round's check (trace-core reach and opens; Relief's 01:40 P3).
    watchRoundCut: 'Watch until just before round {round} ends',
    // The free replay's note says only where it stops: why (the next step gives the next round its value) is hint 1's
    // reasoning in 2562 Q3 and 2567m Q5 (Relief's 10:04 P3).
    pausedExampleCut: 'The free replay stops just before the example round ends. Hint 1 opens more.',
    diffMissingInside: 'Your paper has {rows} rounds. The replay stops just before your last round ends, before line {line}, which gives the next round its value. What happens next?',
    diffWrongEarly: 'Round {round}, column “{column}”: your paper says {mine}. The replay stops before round {round} starts, just before line {line}, which gives this column its value.',
    diffEmptyEarly: 'Round {round}, column “{column}” is empty on your paper. The replay stops before round {round} starts, just before line {line}, which gives this column its value.',
    diffBoxExtra: 'Your paper goes on after the loop has ended. The replay goes no further, so that it never gives away the value in the box. Look again at where the loop ends.',
    pausedBox: 'Paused here, so that the replay never gives away the value in the box. Work it out, then hand in your answer.',
    // The difference card when the replay stops for the box rather than at a difference (Relief's 23:52 P3).
    diffTitleBox: 'Where the replay stops',
    pauseRuleBox: 'The replay only shows what is already on your paper, and it stops before anything that would give away the value in the box.',
    // Once hint 2 is open in a lesson whose hint 2 has math, the box's value is in it (2567m Q3: □ = 48), so the box
    // texts say what the replay waits for instead (hintCopy; Relief's 11:42 P3).
    diffBoxOpen: 'Your working space matches the computer up to here. The replay goes no further until your answer is right or shown; hint 2 has the full solution.',
    diffBoxEarlyOpen: 'Your working space matches the computer up to here; the rounds after it are not compared. The replay goes no further until your answer is right or shown; hint 2 has the full solution.',
    diffBoxExtraOpen: 'Your paper goes on after the loop has ended. The replay goes no further until your answer is right or shown. Look again at where the loop ends.',
    pausedBoxOpen: 'Paused here: the replay goes no further until your answer is right or shown. Hint 2 has the full solution; hand in your answer.',
    pausedBoxEarlyOpen: 'Paused early, before anything the box changes: the replay goes no further until your answer is right or shown. Hint 2 has the full solution; hand in your answer.',
    pauseRuleBoxOpen: 'The replay only shows what is already on your paper, and it stops at the box until your answer is right or shown.',
    workedBoxLine: 'Line {n} with the box filled in:',
    // E18 a misprint on the paper (the trace's misprints): shown under the code, which stays as printed.
    misprintOne: 'Misprint on the paper: line {lines} prints “{printed}”, which is not C. The program reads it as “{intended}”.',
    misprintMany: 'Misprint on the paper: lines {lines} print “{printed}”, which is not C. The program reads each as “{intended}”.',
    // E19 grid answers (TraceLesson.answer 'grid'): what each part asks of the printed grid; {text} is the cell counted.
    gridDet: 'the determinant', gridSum: 'the sum of all the numbers', gridCentreLetter: 'the letter in the centre',
    gridCentreNumber: 'the number in the centre', gridCount: 'the number of {text}s',
    answerLabelGrid: 'Answer each part', answerHelpGrid: 'Write one whole number or one letter in each box.', checkGrid: '{name} is right',
    // A letter part is marked as printed: said under the boxes when a part asks for a letter (Relief's 23:52 P3).
    answerHelpGridLetter: 'A letter counts only as the program prints it: a capital is not the same as a small letter.',
    markSchemeGrid: '{points} when every answer is right. Like the real paper, only the answer box is marked; the working space is for you.',
    workedGrid: 'Each answer, from what the program prints:',
    // E20 product answers (TraceLesson.answer 'product'): {name} is the product as the question writes it (AB).
    answerLabelProduct: 'Write {name}, one number in each box', answerHelpProduct: 'Each box is one cell of {name}: one whole number, in digits.',
    matrixCell: '{name}, row {row}, column {column}', checkProductRow: 'Row {n} of {name} is right',
    markSchemeProduct: '{points} when every row is right. Like the real paper, only the answer box is marked; the working space is for you.',
    workedProduct: 'The two grids the program prints, and their product:',
    // E21 several boxes (TraceLesson.boxes) and a boxes answer: what goes in each box, marked by two rules read from the
    // run (sets.ts answerChecks). The question gives the output (goalTitle). Until the answer is right or shown, the
    // replay hides the values of the boxed variables (hiddenNote; narrationCopy.hidden). {first}, {a} and {b} are the
    // boxed variables the rules name. Each box has its own help: the char's (answerHelpBoxChar) and a number's
    // (answerHelpBoxNumber); both are read as C reads them (box.ts readConstant, Relief's 09:05 P3).
    goalTitle: 'The program must print:',
    answerLabelBoxes: 'What goes in each box?',
    answerHelpBoxes: 'Write one value for each box. You don’t need the semicolon.',
    answerHelpBoxChar: 'a letter, alone or in single quotes (\'X\'), or its code',
    answerHelpBoxNumber: 'a whole number',
    checkBoxesFirst: 'The value for {var} prints the first letter', checkBoxesStep: 'The values for {a} and {b} make each next letter',
    // The Owner's rule (3 Oct, "j − m = 1 only"): the first letter and the step, never a value that only wraps around.
    markSchemeBoxes: '{points} when your values give the first letter and the step from one letter to the next, as the output shows. Many sets of values do that, and each one is right, except values that work only by wrapping around (each char holds only 256 values). Like the real paper, only the answer box is marked; the working space is for you.',
    // The step's note says nothing about the first letter, which may be wrong too (Relief's 09:05 P3).
    boxesWrap: 'Your boxes make {a} − {b} = {value}. {first} holds only 256 values, so on this compiler {value} wraps around and moves each letter as far as the right step would. That depends on the compiler: give the step the letters really move by.',
    boxesWrapFirst: 'Your box for {first} holds {value}. {first} holds only 256 values, so on this compiler {value} wraps around to the first letter. That depends on the compiler: give the letter itself, or its code (0 to 255).',
    // A box written with a leading 0 (sets.ts boxesOctal): C reads it in base 8 (Relief's 10:04 P3). No article "a":
    // 2566m Q1 has a variable a, which prose draws as code.
    boxesOctal: 'Your box for {var} holds {value}. C reads numbers that start with 0 in base 8, so {value} is {octal}, not {decimal}.',
    boxesOctalBad: 'Your box for {var} holds {value}. C reads numbers that start with 0 in base 8, which has no 8 or 9, so C cannot read {value}.',
    // Added to either, unless the value written without its 0 would only wrap around too (Relief's 13:20 P3).
    boxesOctalAdvice: 'Write it without the leading 0.',
    workedBoxes: 'The lines with each box filled in:',
    // "Boxes" alone would also mean the memory boxes (Relief's 09:05 P3).
    hiddenNote: 'The boxes in the code hide {names} until your answer is right or shown.',
    // The scratch paper under the working table (the Owner, 3 Oct): answers worked out as C does (scratch-calc.ts). The
    // help, notes and errors are prose (Prose), where a lone "a" could be a lesson's variable (2566m Q1), so they say none;
    // so does the add button (lessons.test reads every copy text). The help's example is no lesson's answer (2567m Q4's is 17).
    calcTitle: 'Scratch paper',
    calcHelp: 'Optional. Write any calculation, like 23 % 4, to see its answer the way C works it out: 7 / 2 is 3. Write your own answer after = to check it. Other lines are notes.',
    calcLine: 'Line {n}', calcAdd: 'Add another line', calcRemove: 'Remove the last line', calcMax: 'The scratch paper has room for {n} lines.',
    calcTrue: 'true', calcFalse: 'false', calcRight: 'right', calcWrong: 'not right: C gives {value}',
    // True about C (Claude's fix round 1, 3 Oct): C compiles 1 / 0 (it has no answer to give); 010 is 8, 09 does not compile.
    calcOctal: 'base 8', calcOverflow: 'outside what an int holds',
    // After an int overflow C promises no value, but the compiled program prints the 32-bit one, which a check accepts
    // too; a ✗ there never says "C gives" a value no int holds (Relief, 4 Oct). {wrapped} is that value.
    calcOverflowWrapped: 'outside what an int holds: compilers usually print {wrapped}',
    calcWrongWrapped: 'not right: outside what an int holds; compilers usually print {wrapped}', calcWrongOutside: 'not right: outside what an int holds',
    // 0.1f and (float) are refused (Relief, 4 Oct: a float is not a double, 0.1f == 0.1 is 0).
    calcFloat: 'float is not worked out here: the lessons use int and double',
    // A paste with more lines or characters than the paper holds (said, and shown under the lines).
    calcPasteCut: 'Some of the pasted text did not fit',
    // ÷ is C's / on the paper; the hints' 99 ÷ 5 = 19.8 is 19 in C (scratch-calc.ts whole-division).
    calcWholeDivision: '÷ read as C’s /: whole numbers drop the remainder',
    calcConversion: 'outside what this type holds: C leaves the result undefined',
    calcDivideByZero: 'Dividing by 0 gives C no number to work with', calcModuloDouble: '% works on int values only (7, not 7.0)',
    calcOctalDigit: 'Whole numbers that start with 0, like 010, are base 8 in C, which uses only the digits 0 to 7', calcCharLiteral: "One letter or symbol between ' ', like 'A'",
    calcShiftRange: 'Shift by 0 to 31 only', calcUnsupported: 'The scratch paper does not work this out', calcIncomplete: 'The calculation is not finished yet',
    // 3 x 4, 2(3), 3 4 (times as school writes it); 5--3 (C reads -- as one sign, not minus minus 3).
    calcTimesSign: 'C writes times as *', calcDecrement: 'C reads -- or ++ as one sign that changes one variable by 1: write it like 5 - -3 or 3 + +4',
    // What the screen reader hears once the learner stops typing in a line.
    calcSays: 'Line {n}: {result}',
  },
  th: {
    steps: ['ทายก่อน', 'ลองทำ', 'แก้ไข', 'อธิบาย', 'เสร็จ'], stepsLabel: 'ขั้นตอนบทเรียน', stepOf: 'ขั้นที่ {n} จาก 5 · {name}', notNeeded: 'ไม่ต้องทำ',
    predictTitle: 'ลองทายก่อน', pass: 'ถูกตั้งแต่ครั้งแรก', more: 'คงต้องแก้อีกรอบ', unsure: 'ยังไม่แน่ใจ',
    predictHelp: 'เลือกก่อนส่งคำตอบครั้งแรก แล้วจะล็อกไว้', predictLocked: 'บันทึกไว้สำหรับการส่งครั้งแรกแล้ว',
    predictSaved: 'บันทึกไว้สำหรับการส่งครั้งแรกแล้ว: “{choice}”', predictNone: 'ครั้งนี้ไม่ได้ทายไว้', predictLockedLine: 'คำทาย: “{choice}” · ล็อกแล้ว', seeRecap: 'ดูสรุปด้านล่าง',
    nudge: 'ลองทายก่อนไหม? แตะครั้งเดียวเท่านั้น', nudgeChoose: 'เลือกเลย', nudgeSkip: 'ส่งเลย',
    sheet: 'กระดาษฝึก · จาก{paper} · ข้อ {number} จาก {questions} ข้อ', point: '{n} คะแนน', points: '{n} คะแนน',
    instruction: 'ฝึกทำข้อสอบข้อเขียนข้อนี้ด้วยมือเหมือนสอบจริง ไล่โค้ดในพื้นที่ทด (หรือบนกระดาษของตัวเอง) แล้วเขียนสิ่งที่โปรแกรมพิมพ์ออกมาให้ตรงทุกตัวอักษรในช่องคำตอบ',
    skipToAnswer: 'ข้ามไปที่ช่องคำตอบ', codeLabel: 'โปรแกรมตามที่พิมพ์ในข้อสอบ', line: 'บรรทัด {n}', currentLine: 'บรรทัดปัจจุบัน',
    workingTitle: 'พื้นที่ทด', workingHelp: 'ไม่บังคับ เหมือนพื้นที่ว่างในกระดาษข้อสอบ แต่ละคอลัมน์คือหนึ่งบรรทัดในลูป เรียงตามลำดับที่ทำงาน ให้เขียนค่าที่บรรทัดนั้นใส่ไว้ในกล่อง',
    workingCaption: 'พื้นที่ทด: หนึ่งแถวต่อหนึ่งรอบของลูป', round: 'รอบที่ {n}', example: 'ตัวอย่าง', given: '(ให้มาแล้ว)',
    roundStart: 'ตอนเริ่มรอบ', writes: 'ได้ค่า {var}', watchExample: 'ดูรอบที่ 1 (ฟรี)',
    addRound: 'เพิ่มรอบ', removeRound: 'ลบรอบสุดท้าย', maxRounds: 'กระดาษมีที่สำหรับ {n} รอบ',
    answerTitle: 'คำตอบสุดท้าย', answerStory: 'ม้วนคำตอบของผู้ดูแลเกาะ', answerLabel: 'โปรแกรมพิมพ์อะไรออกมา?', answerHelp: 'เขียนให้ตรงกับที่พิมพ์ออกมาทุกตัวอักษรและช่องว่าง หนึ่งบรรทัดต่อหนึ่งบรรทัดที่พิมพ์',
    showSpaces: 'แสดงช่องว่าง', checkerReads: 'เครื่องตรวจอ่านได้ว่า:',
    markSummary: 'วิธีตรวจ: {points}',
    markScheme: 'ได้ {points} เมื่อทุกบรรทัดที่พิมพ์ตรงทุกตัวอักษร ช่องว่างที่หัวหรือท้ายบรรทัดไม่นับ (กติกาฝึกของเรา) เหมือนข้อสอบจริง ตรวจเฉพาะช่องคำตอบ ส่วนพื้นที่ทดมีไว้ช่วยคิด',
    markSchemeExact: 'ได้ {points} เมื่อทุกบรรทัดที่พิมพ์ตรงทุกตัวอักษร ข้อนี้นับช่องว่างที่หัวบรรทัดด้วย ส่วนช่องว่างท้ายบรรทัดไม่นับ (กติกาฝึกของเรา) เหมือนข้อสอบจริง ตรวจเฉพาะช่องคำตอบ ส่วนพื้นที่ทดมีไว้ช่วยคิด',
    handIn: 'ส่งคำตอบ', handingIn: 'กำลังส่ง…', writeFirst: 'เขียนคำตอบในช่องคำตอบก่อนนะ', changedSince: 'แก้ไขหลังส่งคำตอบแล้ว',
    saveError: 'ตรวจคำตอบแล้ว แต่ยังบันทึกผลไม่ได้ ส่งคำตอบอีกครั้งเพื่อบันทึก',
    resultTitle: 'ส่งครั้งที่ {n}:', notYet: 'ยังไม่ใช่: โปรแกรมพิมพ์ออกมาไม่ตรงกับคำตอบนี้', exact: 'ถูกต้องเป๊ะ {learner}!', score: '{got} จาก {points}',
    yourAnswer: 'คำตอบที่ส่ง:', yourAnswerSpaces: 'คำตอบที่ส่ง (· แต่ละจุดคือช่องว่าง 1 ช่อง):', emptyAnswer: '(ว่าง)', right: 'ถูก', notYetShort: 'ยังไม่ใช่',
    checkLine: 'บรรทัดที่ {n} ของผลลัพธ์ตรงทุกตัวอักษร', checkCount: 'ไม่มีบรรทัดขาดหรือเกิน',
    diffTitle: 'จุดแรกที่กระดาษต่างจากคอมพิวเตอร์',
    diffWrong: 'รอบที่ {round} คอลัมน์ “{column}”: ในกระดาษเขียนว่า {mine} รีเพลย์จะหยุดก่อนบรรทัด {line}',
    diffEmpty: 'รอบที่ {round} คอลัมน์ “{column}” ยังว่างอยู่ในกระดาษ รีเพลย์จะหยุดก่อนบรรทัด {line}',
    diffMissing: 'ในกระดาษมี {rows} รอบ รีเพลย์จะหยุดหลังรอบสุดท้ายในกระดาษ ก่อนบรรทัด {line} ต่อจากนั้นจะเกิดอะไรขึ้น?',
    diffExtra: 'ในกระดาษมีรอบที่คอมพิวเตอร์ไม่ได้ทำ (รอบที่ {round}) ลองดูการตรวจเงื่อนไขในบรรทัด {line} อีกครั้ง',
    diffOutput: 'พื้นที่ทดตรงกับคอมพิวเตอร์แล้ว ลองตรวจคำตอบอีกครั้ง: ตรงกับที่บรรทัด {line} พิมพ์ทุกตัวอักษรไหม?',
    diffBlank: 'พื้นที่ทดยังว่างหลังแถวตัวอย่าง ลองเขียนทีละรอบแล้วส่งอีกครั้ง รีเพลย์จะหยุดตรงจุดแรกที่กระดาษต่างจากคอมพิวเตอร์',
    pauseRule: 'รีเพลย์จะแสดงเฉพาะสิ่งที่อยู่บนกระดาษแล้ว และหยุดตรงจุดแรกที่ต่างจากคอมพิวเตอร์',
    diffUnlock: 'ดูจุดแรกที่กระดาษต่างจากคอมพิวเตอร์ (ใช้คำใบ้ที่ 1)', diffCost: 'ใช้คำใบ้ที่ 1: ยังได้ XP แต่จะไม่ได้โบนัส +20 ของการไม่ใช้คำใบ้',
    watchToThere: 'ดูรีเพลย์ถึงจุดนั้น', goToBox: 'ไปที่ช่องนี้', fixAgain: 'แก้กระดาษแล้วส่งอีกครั้ง พื้นที่ทดและคำตอบยังอยู่ครบ',
    hintsTitle: 'คำใบ้', hintsUsed: 'ใช้แล้ว {n} จาก 2', revealHint: 'เปิดคำใบ้ที่ {n} จาก 2', hintCost: 'ใช้คำใบ้แล้วยังได้ XP แต่จะไม่ได้โบนัส +20 ของการไม่ใช้คำใบ้',
    hint2Full: 'คำใบ้ที่ 2 แสดงวิธีทำทั้งหมด รวมถึงคำตอบด้วย',
    watchRound: 'ดูรีเพลย์ถึงจบรอบที่ {round}', showAnswer: 'ดูตัวอย่างคำตอบ', showAnswerLocked: 'ปุ่มดูตัวอย่างคำตอบจะเปิดได้หลังใช้คำใบ้ครบ 2 ข้อ',
    confirmAnswer: 'เปิดตัวอย่างคำตอบหรือไม่? ยังต้องเขียนและส่งคำตอบเอง แต่จะไม่ได้โบนัสการไม่ใช้คำใบ้ในบทเรียนนี้ และข้อนี้เมื่อทำผ่านจะได้คะแนนฝึกครึ่งหนึ่ง',
    confirmAnswerRetry: 'เปิดตัวอย่างคำตอบหรือไม่? ถ้าเปิด ข้อนี้จะยังได้คะแนนฝึกครึ่งหนึ่ง ฝึกอีกครั้งและทำผ่านโดยไม่เปิดคำตอบ จึงจะได้คะแนนฝึกเต็มคืน',
    cleanRetry: 'คะแนนฝึกเต็มกลับมาแล้ว',
    confirmYes: 'เปิดเลย', confirmNo: 'ยังก่อน', workedTitle: 'ตัวอย่างคำตอบ', computerTable: 'ตารางของคอมพิวเตอร์',
    patternsTitle: 'แถวของคอมพิวเตอร์เป็นแท่ง', patternsHelp: 'หนึ่งแท่งต่อหนึ่งแถวของตาราง ค่ายิ่งมาก แท่งยิ่งสูง กฎแต่ละข้ออ่านจากทั้งลูป',
    patternsHelpWorking: 'หนึ่งแท่งต่อหนึ่งแถวของตาราง ค่ายิ่งมาก แท่งยิ่งสูง กฎจะบอกเมื่อคำตอบถูก หรือเมื่อเปิดดูตัวอย่างคำตอบแล้ว',
    patternBars: '{var} ทีละรอบ',
    stripVarLine: '{var} (บรรทัด {n})', stripVarLoopEnd: '{var} (เมื่อลูปบรรทัด {n} จบ)', stripPrints: 'ผลลัพธ์ของบรรทัด {n}',
    patternAddsBefore: '{var} บวก {other} ของรอบก่อนหน้าเข้าไปทุกรอบ',
    patternSame: '{var} คงที่เท่ากับ {value}', patternUp: '{var} เพิ่มขึ้นทีละ {by} ทุกรอบ', patternDown: '{var} ลดลงทีละ {by} ทุกรอบ',
    patternAdds: '{var} บวก {other} ของรอบเดียวกันเข้าไปทุกรอบ', patternGrowing: '{var} เปลี่ยนไป {first} แล้ว {second} แล้ว {third} แต่ละครั้งเปลี่ยนมากกว่าครั้งก่อน {change}',
    patternGrowingLess: '{var} เปลี่ยนไป {first} แล้ว {second} แล้ว {third} แต่ละครั้งเปลี่ยนน้อยกว่าครั้งก่อน {change}',
    patternTimes: '{var} คูณ {by} ทุกรอบ', patternCycle: '{var} วนซ้ำทุก {period} รอบ: {values}',
    patternLettersUp: '{var} เลื่อนไปข้างหน้า {by} ตัวอักษรทุกรอบ', patternLettersDown: '{var} ถอยหลัง {by} ตัวอักษรทุกรอบ',
    patternSameWithin: '{var} คงที่ภายในแต่ละรอบของลูปนอก',
    patternWithin: 'ในแต่ละรอบของลูปนอก: {rule}', patternStrip: 'ค่าของ {var} ทีละรอบ',
    // Crack the pattern (Owner, 9 Oct 05:17 and 05:25): the learner's own rows as bars, on the lesson itself.
    stageTitle: 'โค้ดทำอะไร',
    stageHelp: 'แตะช่องในตาราง บรรทัดของช่องนั้นจะสว่างขึ้นที่นี่ และคิดด้วยตัวเลขที่{learner}เขียน',
    stageGets: '{var} รับค่า',
    stagePrints: 'พิมพ์',
    stageFits: 'ตรงกับโค้ด',
    gardenCoach: 'เติม {var} ใน{round}', gardenTour: 'ทุกช่องที่เติมในตาราง จะปลูกสวนนี้', gardenTourSkip: 'กด Esc หรือแตะเพื่อข้าม',
    stageLook: 'ลองดูอีกครั้ง',
    stageLookWhy: 'ลองคิด{where} ใหม่ด้วยตัวเลขด้านบน',
    stageNoCheck: 'ค่านี้ให้คิดจากโค้ดเอง', softSaved: 'บันทึกแล้ว ไปต่อได้เลย! ช่องนี้จะตรวจตอนส่งคำตอบ', softPattern: 'เข้ากับรูปแบบของแถวก่อน ๆ เลย! ช่องนี้จะตรวจตอนส่งคำตอบ',
    stageGiven: 'มีให้ในแถวตัวอย่าง',
    stageVars: 'ค่าในตัวแปรตอนนี้',
    stageCheck: 'ตรวจที่{unit}:',
    stageTrue: 'เป็นจริง {round} จึงทำงาน',
    stageFalse: 'เป็นเท็จ ลูปจึงจบ',
    stageBox: 'ค่าในกรอบสี่เหลี่ยมเป็นตัวกำหนดว่าวนกี่รอบ',
    stageBlock: 'บล็อก {id}',
    stageAtStart: 'ตอนเริ่ม{round}',
    stageAtEnd: 'ตอนจบ{round}',
    stageAtExit: 'ตอนลูปด้านในจบ',
    stageFrom: 'จาก{where}',
    stageCheckEnd: 'ตอนจบ{round} ตรวจที่{unit}:',
    stageNextTrue: 'เป็นจริง แถวถัดไปจึงใช้ {outer} ค่าเดิม',
    stageNextFalse: 'เป็นเท็จ {outer} จึงเปลี่ยนค่า และ {var} เริ่มใหม่',
    stageClear: 'แบบชัดเจน',
    stageGame: 'แบบเกม',
    stageViews: 'รูปแบบการแสดง',
    gameTitle: 'แบบเกม',
    gameRound: 'รอบ',
    gameIdle: 'เขียนค่าลงในตาราง',
    gameLegend: 'แตะช่องในตาราง · พิมพ์ค่า · กดเล่นคำตอบในตารางเพื่อตรวจ',
    hudWriting: 'กำลังเขียน', hudRunning: 'กำลังเล่น', hudExample: 'ตัวอย่าง', hudWritten: 'เขียนแล้ว {n} รอบ',
    gameBox: 'กรอบสี่เหลี่ยมเป็นตัวกำหนด',
    gameTrack: 'รอบที่เขียนแล้ว', sceneNext: 'รอบถัดไป', sceneEarlier: 'รอบก่อนหน้า',
    jumpTitle: 'กระโดดไปรอบที่อยู่ไกล',
    jumpHelp: 'เลือกช่องและรอบที่อยู่ไกล กฎจากแถวที่{learner}เขียนบอกค่าได้โดยไม่ต้องเขียนทุกแถว', jumpNeedRows: 'เขียนในตารางให้ได้อย่างน้อยสามรอบก่อน แล้วเลือกรอบที่อยู่ไกลตรงนี้ กฎจากแถวที่เขียนจะบอกค่าให้', jumpNoColumns: 'ข้อนี้ไม่มีค่าที่เปลี่ยนไปในแต่ละรอบ จึงไม่มีรอบไกลให้กระโดดไป', jumpWriteNext: 'เขียนรอบถัดไป', jumpBackToTable: 'กลับไปที่ตาราง',
    crackEmptyState: 'เขียนในตารางสักสองสามแถวก่อน แล้วส่วนนี้จะเปิดให้ใช้', crackGoTable: 'ไปที่ตาราง', sheetClose: 'ปิด',
    runSaved: 'เล่นค่าที่เขียนไว้ครบแล้ว ช่องที่ขึ้นว่าบันทึกแล้วจะตรวจตอนส่งคำตอบ',
    runMine: 'เล่นคำตอบในตาราง', runStop: 'หยุด', runGoing: 'กำลังเล่น: {where}', runLook: 'อืม ลองดูอีกที: {where}', runAllFit: 'ทุกค่าที่เขียนไว้ตรงกับโค้ด',
    runNothing: 'เขียนในตารางสักหนึ่งรอบก่อน แล้วค่อยกดเล่น', runWhereLine: '{round} บรรทัด {n}',
    runLogTab: 'บันทึกการเล่น', runLogTitle: 'บันทึกการเล่น', runLogEmpty: 'กดเล่นคำตอบแล้วจะเห็นแต่ละขั้นที่นี่: บรรทัด ค่าที่เขียน และคำตอบในช่อง', runLogIs: '{name} เป็น {value}', runLogWas: '{name} เคยเป็น {value}',
    runLogWrote: 'เขียนว่า', runLogPrinted: 'เขียนว่าพิมพ์', runLogSaved: 'บันทึกไว้', calcEmptyState: 'คิดเลขตรงนี้ได้เลย', calcStart: 'เริ่มเขียนบรรทัดแรก',
    hintsEmptyState: 'ถ้าติด เปิดคำใบ้แรกได้ คำใบ้บอกแนวคิด ไม่ได้บอกคำตอบ', resultEmptyState: 'ส่งคำตอบก่อน แล้วคำตอบกลับจากผู้ดูแลเกาะจะขึ้นที่นี่', resultGoAnswer: 'ไปที่ช่องคำตอบ',
    jumpChanges: 'การเปลี่ยนต่อรอบ (จากแถวที่เขียน):',
    jumpRound: 'กระโดดไปรอบที่',
    jumpColumn: 'ช่อง',
    jumpScratch: 'เริ่มคิดบนกระดาษทด',
    jumpValue: '{var} ใน{round}',
    jumpCheck: 'ตรวจค่าของฉัน',
    jumpRight: 'ถูกต้อง: ค่าที่เขียนตรงกับโค้ดใน{round}', jumpRightTitle: 'กระโดดถึงแล้ว!', jumpTryAgain: 'ลองใหม่อีกครั้ง',
    jumpLook: 'จาก{from} ถึง{to} กระโดด {n} ครั้ง ลองดูว่ากฎที่หาได้เพิ่มเท่าไรต่อรอบ',
    jumpNone: 'ค่านี้ตรวจที่นี่ไม่ได้ ให้คิดบนกระดาษทด',
    jumpCount: 'จาก{from} ถึง{to} กระโดด {n} ครั้ง',
    jumpNoCheck: 'คิดรอบไกล ๆ บนกระดาษทด ตารางนี้ตรวจให้ที่นี่ไม่ได้',
    jumpNoRule: 'แถวล่าสุดยังไม่เห็นกฎที่คงที่ ลองเขียนอีกหนึ่งรอบ หรือดูการเปลี่ยนอีกครั้ง',
    jumpRuleUp: '{var} เพิ่มขึ้นรอบละ {d}',
    jumpRuleDown: '{var} ลดลงรอบละ {d}',
    jumpRuleTwo: '{var} แต่ละค่าคือสองค่าก่อนหน้าบวกกัน',
    jumpRuleGrow: '{var} เปลี่ยนมากขึ้นกว่ารอบก่อนรอบละ {e}',
    jumpRuleTimes: '{var} คูณด้วย {r} ทุกรอบ', jumpRuleCycle: '{var} เปลี่ยนแบบเดิม {k} ครั้ง ({changes}) วนซ้ำไปเรื่อย ๆ ทุก {k} รอบจึงเปลี่ยนไปรวม {s}',
    jumpSumIs: 'ดังนั้น{round}: {var} = ค่าล่าสุด + กระโดด {k} ครั้ง =',
    jumpTwoHow: 'ข้อนี้ไม่มีสูตรสั้น ให้เก็บ {var} สองค่าล่าสุดแล้วบวกกันไปทีละรอบบนกระดาษทด',
    jumpTimesHow: '{var} = {last} × {r} คูณซ้ำ {k} ครั้ง',
    jumpInTable: 'รอบนี้มีอยู่ในตารางแล้ว',
    jumpRuleSame: '{var} เท่าเดิมทุกรอบ',
    jumpLetters: 'ค่าเหล่านี้ไม่ใช่ตัวเลข ให้ไล่โค้ดทีละรอบบนกระดาษทด',
    jumpGuessIf: 'เดาไว้ก่อนแล้วลองตรวจ:',
    jumpGuessTest: 'ลองเขียนอีกสองแถวเพื่อดูว่าโค้ดเป็นไปตามกฎนี้จริงไหม',
    jumpLoopStill: 'ใน{round} ลูปยังทำงานอยู่ไหม ลองใส่ค่า {var} ลงในเงื่อนไขที่{unit}',
    jumpFix: 'ลองดู{round}อีกครั้งก่อน เพราะการกระโดดเริ่มจากแถวที่เขียน',
    gameDone: 'เสร็จแล้ว',
    gameFits: 'เย้! ตรงกับโค้ด',
    gameLook: 'อืม ลองดูอีกครั้ง',
    gameWon: 'กฎของ{learner}ไปถึง{round}แล้ว!',
    gameEnded: 'ลูปจบแล้ว!',
    stageSourceLine: '{unit} ใน{round}',
    stageSourceStart: 'ตอนเริ่ม{round}',
    stageSourceEnd: 'ตอนจบ{round}',
    stageLookWhyCopy: '{var} คัดลอกค่า{from} ลองดูช่องนั้นอีกครั้ง',
    stageLookWhyStep: 'ลองดูอีกครั้งว่า {var} เปลี่ยนจากแถวก่อนอย่างไร',
    stageNextOver: 'เป็นเท็จ และเมื่อ {outer} เปลี่ยนค่า {check} ก็เป็นเท็จ ลูปจึงจบ',
    stageSayFits: 'ค่าที่เขียนตรงกับโค้ด',
    stageSayLook: 'ลองดูค่าที่เขียนอีกครั้ง',
    crackLink: 'แถวเยอะเกินจะเขียนครบ? ถอดรหัสรูปแบบ',
    crackTitle: 'ถอดรหัสรูปแบบ', toolsTitle: 'เครื่องมือ', resultTab: 'ผลการส่ง', toolJump: 'กระโดดไปรอบไกล', howTo: 'วิธีตอบ', predictChange: 'เปลี่ยน', 
    crackWhy: 'หาว่าค่าเปลี่ยนไปอย่างไรในแต่ละแถว แล้วใช้รูปแบบนั้นหาแถวที่อยู่ไกลออกไป',
    crackLead: 'เดาแท่งถัดไป แล้วเขียนค่านั้นลงไป', crackMore: 'วิธีดูเพิ่มเติม', crackFound: 'เจอรูปแบบแล้ว!', patternRule: 'กฎ',
    crackMine: 'หนึ่งแท่งต่อหนึ่งแถว ค่ายิ่งมาก แท่งยิ่งสูง แท่งที่มีแต่ขอบคือแถวตัวอย่าง แท่งทึบคือแถวที่{learner}เขียนเอง',
    crackHide: 'ซ่อนส่วนนี้',
    crackShow: 'แสดงส่วนนี้',
    crackPick: 'คอลัมน์ไหน?',
    crackLatest: '{var} ใน{round}: {value}',
    crackEmpty: 'ผลต่างจะขึ้นใต้แท่ง เมื่อคอลัมน์นี้มีค่าในสองแถวติดกัน',
    crackNoBars: 'คอลัมน์นี้เป็นข้อความ ไม่ใช่ตัวเลขหรือตัวอักษรตัวเดียว จึงไม่มีแท่ง ลองเลือกคอลัมน์อื่น',
    crackChangeSays: 'เปลี่ยน {change} จาก{prev}',
    crackTwiceSays: 'ผลต่างของผลต่าง {change}',
    crackChanges2: 'ดูผลต่างของผลต่าง',
    crackNextLabel: '{round} ยังไม่รู้ค่า เปิดบรรทัดในกระดาษทดเพื่อคิดหา',
    crackPaperFull: 'กระดาษทดเต็มแล้ว ลบสักบรรทัดก่อน',
    crackCheck: 'ใน{round} เงื่อนไขบรรทัด {n} ยังเป็นจริงไหม? ถ้าเป็นเท็จ ลูปจะจบ และไม่มีแถวต่อไปแล้ว',
    crackAskTitle: 'ลองสังเกต',
    crackAsk1: 'แท่งสูงขึ้น ต่ำลง หรือเท่าเดิม?',
    crackAsk2: 'ดูผลต่างใต้แท่ง เท่ากันทุกครั้งไหม? ถ้าไม่เท่า ลองหารูปแบบจากผลต่างเหล่านั้นอีกที',
    crackAsk3: 'มีคอลัมน์ไหนเพิ่มขึ้นเท่ากับค่าของอีกคอลัมน์ไหม? ลองเลือกทีละคอลัมน์แล้วเทียบกัน',
    crackAsk4: 'หาเจอแล้วใช่ไหม? ใช้รูปแบบนั้นในกระดาษทดหาค่าของแถวที่อยู่ไกลออกไป ระวัง: จาก{first} ถึง{fifth} กระโดด 4 ครั้ง ไม่ใช่ 5 ครั้ง',
    crackComputer: 'ทุกแถวที่คอมพิวเตอร์ทำ',
    crackNextHint: 'แตะ ? เพื่อคิดหาค่าของ{round} ในกระดาษทด',
    crackSameSays: 'ไม่เปลี่ยนจาก{prev}',
    crackTwiceKey: 'ใต้แท่ง: ผลต่างจากแถวก่อน แล้ว (เส้นประ) ผลต่างของผลต่าง',
    crackStrip: 'ค่าของ {var} ในกระดาษ ทีละแถว',
    crackCheckOuter: 'เมื่อเงื่อนไขบรรทัด {n} เป็นเท็จ จะหยุดแค่ลูปด้านใน แล้วลูปนอกบรรทัด {m} จะวนต่ออีกครั้ง จึงยังมีแถวต่อไปอีก ตารางจะจบเมื่อเงื่อนไขบรรทัด {m} เป็นเท็จ',
    crackCheckThen: 'แต่ละลูปมีเงื่อนไขของตัวเอง (บรรทัด {lines}) ถ้าเงื่อนไขของลูปไหนเป็นเท็จ ลูปนั้นจบ แล้วลูปถัดไปจะทำต่อในแถวถัดไป ตารางจะจบหลังลูปสุดท้าย',
    crackNextTable: 'แตะ ? เพื่อเขียน{round} ในตาราง',
    crackNextLabelTable: '{round}: เขียนในตาราง',
    crackFew: 'เขียนในตารางก่อนสัก 2-3 แถว แล้วผลต่างจะขึ้นตรงนี้',
    crackRowsOnly: 'แถวมีเฉพาะครั้งที่{when}',
    crackCheckEvery: 'โปรแกรมตรวจเงื่อนไขของลูปบรรทัด {n} ทุกครั้งที่วน และตารางจะจบเมื่อเงื่อนไขนั้นเป็นเท็จ',
    crackCheckBox: 'เงื่อนไขบรรทัด {n} มีช่องที่ต้องหา ตารางจะจบเมื่อเงื่อนไขนี้เป็นเท็จ ช่องนั้นจึงเป็นตัวกำหนดว่ามีกี่แถว',
    crackChanges2Hide: 'ซ่อนผลต่างของผลต่าง',
    crackInside: '{inner} ภายใน {outer}',
    crackCheckThenOuter: 'แต่ละลูปอยู่ในลูปนอกของตัวเอง (บรรทัด {pairs}) ถ้าเงื่อนไขลูปในเป็นเท็จ ลูปนอกจะทำครั้งถัดไป ถ้าเงื่อนไขลูปนอกเป็นเท็จ ลูปถัดไปจะทำต่อในแถวถัดไป ตารางจะจบหลังลูปสุดท้าย',
    crackComputerHelp: 'แท่งด้านบนมาจากแถวที่{learner}เขียน ด้านล่างเป็นของคอมพิวเตอร์ พร้อมกฎของแต่ละคอลัมน์ที่อ่านจากทั้งลูป รูปแบบที่หาไว้ใช้ได้จนจบไหม?',
    workedScreen: 'สิ่งที่โปรแกรมพิมพ์ออกมา:', workedScreenSpaces: 'สิ่งที่โปรแกรมพิมพ์ออกมา (· แต่ละจุดคือช่องว่าง 1 ช่อง):',
    replayTitle: 'ถึงตาคอมพิวเตอร์', watchComputer: 'ดูคอมพิวเตอร์ไล่โค้ด', replaySource: 'บันทึกจากโปรแกรม C นี้ที่คอมไพล์ด้วย {compiler} เบราว์เซอร์แค่เล่นซ้ำเท่านั้น',
    close: 'ปิด', start: 'เริ่มใหม่', back: 'ย้อนหนึ่งขั้น', next: 'ขั้นต่อไป', nextRound: 'รอบถัดไป', play: 'เล่น', pause: 'หยุด', end: 'ไปตอนจบ', toPause: 'ไปจุดที่หยุด', showAllLines: 'แสดงทุกบรรทัด',
    finishLoop: 'ไปจนลูปบรรทัด {line} จบ',
    replayLabel: 'รีเพลย์', stepN: 'ขั้นที่ {n}', stepNofM: 'ขั้นที่ {n} จาก {m}', sliderText: 'ขั้นที่ {n} บรรทัด {line} รอบที่ {round}', beforeStart: 'ยังไม่มีอะไรทำงาน',
    roundNow: 'รอบที่ {round} · {var} = {value}', boxes: 'กล่องความจำ', noValue: 'ยังไม่มีค่า', was: 'ค่าเดิม {old}',
    controlChar: 'ไม่มีตัวอักษร ({code})',
    loopCheck: 'ตรวจเงื่อนไขลูป', lampTrue: '{filled} เป็นจริง: ทำรอบที่ {round}', lampFalse: '{filled} เป็นเท็จ: ลูปจบ',
    loopCheckAt: 'ตรวจเงื่อนไขลูป บรรทัด {line}', checkAt: 'ตรวจเงื่อนไข บรรทัด {line}',
    lampLoopTrue: '{filled} เป็นจริง: ลูปนี้วนครั้งที่ {round}', lampLoopFalse: '{filled} เป็นเท็จ: ลูปนี้จบ',
    lampIfTrue: '{filled} เป็นจริง: {then}', lampIfFalse: '{filled} เป็นเท็จ: {then}', lampIfFalseElse: '{filled} เป็นเท็จ: {then} แล้ว{else}',
    lampCheckTrue: '{filled} เป็นจริง', lampCheckFalse: '{filled} เป็นเท็จ',
    letterCell: 'ตัวอักษร', quizLetterHelp: "พิมพ์ตัวอักษรนั้นได้เลย จะมีเครื่องหมาย ' ' ครอบหรือไม่ก็ได้",
    screen: 'หน้าจอ', nothingPrinted: '(ยังไม่มีอะไรพิมพ์ออกมา)', drawIt: 'วาดเป็นตาราง',
    drawLegend: 'หนึ่งช่องคือหนึ่งตัวอักษรที่พิมพ์ ช่องที่ขอบเป็นจุด ๆ คือเว้นวรรค ช่องที่ระบายสีคือตัวที่เพิ่งพิมพ์ออกมา และช่องที่ขอบเป็นเส้นประหนาคือตำแหน่งของตัวถัดไป',
    yours: 'ในกระดาษ {mine}', firstDifference: 'จุดแรกที่ต่างกัน',
    pausedPaper: 'หยุดตรงนี้: นี่คือจุดแรกที่กระดาษต่างจากคอมพิวเตอร์ แก้แล้วส่งคำตอบอีกครั้ง',
    pausedMatch: 'พื้นที่ทดตรงกับคอมพิวเตอร์จนจบ จุดที่ต่างจึงอยู่ที่คำตอบ ลองคิดคำตอบใหม่จากตารางในพื้นที่ทด แล้วส่งอีกครั้ง',
    pausedExample: 'รีเพลย์ฟรีแสดงเฉพาะรอบตัวอย่าง คำใบ้ที่ 1 จะเปิดเพิ่ม',
    pausedHint1: 'คำใบ้ที่ 1 เปิดรีเพลย์ได้ถึงตรงนี้ คำใบ้ที่ 2 จะเปิดเพิ่ม',
    pausedHint2: 'คำใบ้เปิดรีเพลย์ได้ถึงตรงนี้ ส่วนที่เหลือจะเปิดเมื่อคำตอบถูก หรือเมื่อดูตัวอย่างคำตอบ',
    ended: 'โปรแกรมจบแล้ว หน้าจอแสดง {output}', pausedAt: 'หยุดที่ขั้นที่ {n} {sentence}',
    quizTitle: 'ถึงตา{learner}แล้ว', quizAnswer: 'คำตอบสำหรับ {var}', quizCheck: 'ตรวจ', quizShow: 'ขอดูคำตอบ', quizRight: 'ใช่แล้ว: {value}',
    paperVsComputer: 'กระดาษเทียบกับคอมพิวเตอร์: ตรงกัน {same} จาก {rows} รอบ', habitsTitle: 'เคล็ดลับทำข้อสอบ',
    trapTitle: 'การ์ดกับดัก', trapLabel: 'กับดัก', trapRuleLabel: 'กฎที่ต้องจำ', trapLine: 'บรรทัด {n}',
    paperVsComputerPart: 'กระดาษเทียบกับ {rows} รอบแรกของคอมพิวเตอร์: ตรงกัน {same} จาก {rows} รอบ ลูปวนทั้งหมด {total} รอบ',
    recapTitle: 'เก็บแนวคิดนี้ไว้', did: 'สิ่งที่ทำ', changed: 'สิ่งที่ค้นพบ', bigIdea: 'แนวคิดสำคัญ', tryAtHome: 'ลองทำที่บ้าน',
    exampleTitle: 'จากข้อนี้', beforeTest: 'ทบทวนก่อนสอบ', beforeTestOn: 'ตอนนี้แสดงเฉพาะการ์ดที่ต้องจำ กด “ทบทวนก่อนสอบ” อีกครั้งเพื่อดูทั้งหมด',
    termsTitle: 'คำศัพท์ในบทนี้',
    codeNotesTitle: 'โค้ดพร้อมคำอธิบาย', valuesTitle: 'ค่าที่โปรแกรมเปลี่ยน', valueName: 'ตัวแปร',
    codeNotesLabel: 'โปรแกรมตามที่พิมพ์ในข้อสอบ พร้อมบอกบรรทัดที่เป็นกับดัก',
    valueBefore: 'ก่อนเข้าลูป', valueAfter: 'ตอนโปรแกรมจบ',
    noteTitle: 'ความคิดที่อยากเก็บไว้', practiseAgain: 'ฝึกอีกครั้ง', confirmPractise: 'ล้างพื้นที่ทด กระดาษทด และคำตอบเพื่อฝึกอีกครั้งหรือไม่? XP และความคืบหน้ายังอยู่',
    source: 'แหล่งที่มา', loading: 'กำลังเปิดกระดาษฝึก…', loadError: 'เปิดกระดาษฝึกไม่ได้ ลองโหลดหน้านี้ใหม่อีกครั้ง',
    mathSteps: 'คณิตศาสตร์ของคำใบ้ที่ {n} ทีละขั้น',
    hintN: 'คำใบ้ที่ {n}', confirmPractiseYes: 'ล้างแล้วฝึกใหม่', showFewerLines: 'แสดงน้อยลง', stepDone: 'เสร็จแล้ว',
    didNotRun: 'ไม่ได้ทำงาน', sparseCell: 'อาจเว้นว่าง', sparseHelp: 'บางช่องในตารางเว้นว่างได้: ถ้าบรรทัดของคอลัมน์นั้นไม่ได้ทำงานในแถวนั้น ให้เว้นว่างไว้หรือใส่ขีด (-) ก็ได้',
    showAllRows: 'แสดงทั้ง {n} แถว', showFewerRows: 'แสดงแถวน้อยลง',
    exitCell: '{var} เมื่อ {code} เป็นเท็จ บรรทัด {n}', exitFalse: 'เป็นเท็จ', loopEnds: 'ตอนลูปจบ', lineEnds: 'ลูปบรรทัด {n} จบ',
    lampFalseInner: '{filled} เป็นเท็จ: ลูปด้านในสำหรับ {outerVar} = {outer} จบ',
    // loopOnly keeps a space before บรรทัด: in a phone's narrow column the browser found no break after the loanword
    // ลูป and split บรรทัด in the middle (Relief's 08:28 P3, 2566m Q1).
    loopBand: 'ลูปบรรทัด {line} วนขณะที่ {hl}', loopOnly: 'เฉพาะลูป บรรทัด {lines}', notThisLoop: 'ไม่อยู่ในลูปนี้',
    roundEnd: 'ตอนจบรอบ',
    answerLabelSets: 'เขียนแต่ละเซต',
    answerHelpSets: 'เขียนสมาชิกของแต่ละเซต คั่นด้วยช่องว่างหรือจุลภาค จะใส่ { } หรือไม่ก็ได้ ถ้าเซตไม่มีสมาชิกเลยให้เขียน {} ลำดับและตัวที่ซ้ำกันไม่นับ',
    setReads: 'อ่านได้เป็น {set}', checkPart: 'คำตอบ {name} ถูกต้องทุกตัว', checkPartNumbered: 'คำตอบข้อ {label}: {expr} ถูกต้องทุกตัว', workedSets: 'แต่ละเซตจากสิ่งที่โปรแกรมพิมพ์:',
    markSchemeSets: 'ได้ {points} เมื่อทุกเซตถูกต้องเป๊ะ คือมีสมาชิกตรงกันทุกตัว เรียงลำดับอย่างไรก็ได้ เหมือนข้อสอบจริง ตรวจเฉพาะช่องคำตอบ ส่วนพื้นที่ทดมีไว้ช่วยคิด',
    linePrints: 'บรรทัด {n} พิมพ์', printsCell: 'พิมพ์ออกมา',
    box: 'กรอบสี่เหลี่ยม', answerLabelBox: 'ค่าในกรอบสี่เหลี่ยมคือเท่าใด?', answerLabelSum: 'ผลรวมเท่ากับเท่าใด?',
    answerHelpNumber: 'เขียนจำนวนเต็มหนึ่งจำนวน เป็นตัวเลข',
    checkBox: 'ค่าในกรอบสี่เหลี่ยมถูกต้อง', checkSum: 'ผลรวมของตัวเลขที่บรรทัด {n} พิมพ์ถูกต้อง',
    markSchemeNumber: 'ได้ {points} เมื่อตัวเลขถูกต้อง เหมือนข้อสอบจริง ตรวจเฉพาะช่องคำตอบ ส่วนพื้นที่ทดมีไว้ช่วยคิด',
    diffBox: 'พื้นที่ทดตรงกับคอมพิวเตอร์ถึงตรงนี้แล้ว รีเพลย์จะไม่เล่นต่อจากนี้ เพื่อไม่ให้บอกค่าในกรอบสี่เหลี่ยม ลองใช้ตารางในพื้นที่ทดหาค่าในกรอบเอง',
    diffBoxEarly: 'พื้นที่ทดตรงกับคอมพิวเตอร์ถึงตรงนี้แล้ว ส่วนรอบหลังจากนี้ยังไม่ได้เทียบ รีเพลย์จะไม่เล่นต่อจากนี้ เพื่อไม่ให้บอกค่าในกรอบสี่เหลี่ยม ลองใช้ตารางในพื้นที่ทดหาค่าในกรอบเอง',
    pausedBoxEarly: 'หยุดก่อนถึงส่วนที่ค่าในกรอบสี่เหลี่ยมมีผล เพื่อไม่ให้รีเพลย์บอกค่าในกรอบสี่เหลี่ยม ลองหาค่าจากตารางในพื้นที่ทด แล้วส่งคำตอบ',
    pausedEarly: 'หยุดก่อนถึงจุดที่ต่างกัน เพราะขั้นต่อจากนี้เปลี่ยนค่าที่ในกระดาษยังไม่มี รีเพลย์จึงไม่เล่นต่อ แก้กระดาษแล้วส่งอีกครั้ง',
    pauseRuleEarly: 'รีเพลย์แสดงเฉพาะสิ่งที่อยู่บนกระดาษแล้ว ตรงนี้จึงหยุดก่อนถึงจุดที่ต่างกัน เพราะขั้นก่อนหน้าจุดนั้นเปลี่ยนค่าที่ในกระดาษยังไม่มี',
    watchRoundCut: 'ดูรีเพลย์จนเกือบจบรอบที่ {round}',
    pausedExampleCut: 'รีเพลย์ฟรีหยุดก่อนจบรอบตัวอย่างเล็กน้อย คำใบ้ที่ 1 จะเปิดเพิ่ม',
    diffMissingInside: 'ในกระดาษมี {rows} รอบ รีเพลย์จะหยุดก่อนจบรอบสุดท้ายในกระดาษเล็กน้อย ก่อนบรรทัด {line} ซึ่งให้ค่ากับรอบถัดไป ต่อจากนั้นจะเกิดอะไรขึ้น?',
    diffWrongEarly: 'รอบที่ {round} คอลัมน์ “{column}”: ในกระดาษเขียนว่า {mine} รีเพลย์จะหยุดก่อนเริ่มรอบที่ {round} ก่อนบรรทัด {line} ซึ่งให้ค่ากับคอลัมน์นี้',
    diffEmptyEarly: 'รอบที่ {round} คอลัมน์ “{column}” ยังว่างอยู่ในกระดาษ รีเพลย์จะหยุดก่อนเริ่มรอบที่ {round} ก่อนบรรทัด {line} ซึ่งให้ค่ากับคอลัมน์นี้',
    diffBoxExtra: 'ในกระดาษยังเขียนต่อหลังจากที่ลูปจบไปแล้ว รีเพลย์จะไม่เล่นต่อจากนี้ เพื่อไม่ให้บอกค่าในกรอบสี่เหลี่ยม ลองดูอีกครั้งว่าลูปจบตรงไหน',
    pausedBox: 'หยุดตรงนี้ เพื่อไม่ให้รีเพลย์บอกค่าในกรอบสี่เหลี่ยม ลองหาค่าเองแล้วส่งคำตอบ',
    diffTitleBox: 'จุดที่รีเพลย์หยุด',
    pauseRuleBox: 'รีเพลย์แสดงเฉพาะสิ่งที่อยู่บนกระดาษแล้ว และหยุดก่อนถึงส่วนที่จะบอกค่าในกรอบสี่เหลี่ยม',
    diffBoxOpen: 'พื้นที่ทดตรงกับคอมพิวเตอร์ถึงตรงนี้แล้ว รีเพลย์จะไม่เล่นต่อจากนี้จนกว่าคำตอบจะถูกหรือเปิดดูเฉลย คำใบ้ที่ 2 มีวิธีทำทั้งหมดแล้ว',
    diffBoxEarlyOpen: 'พื้นที่ทดตรงกับคอมพิวเตอร์ถึงตรงนี้แล้ว ส่วนรอบหลังจากนี้ยังไม่ได้เทียบ รีเพลย์จะไม่เล่นต่อจากนี้จนกว่าคำตอบจะถูกหรือเปิดดูเฉลย คำใบ้ที่ 2 มีวิธีทำทั้งหมดแล้ว',
    diffBoxExtraOpen: 'ในกระดาษยังเขียนต่อหลังจากที่ลูปจบไปแล้ว รีเพลย์จะไม่เล่นต่อจากนี้จนกว่าคำตอบจะถูกหรือเปิดดูเฉลย ลองดูอีกครั้งว่าลูปจบตรงไหน',
    pausedBoxOpen: 'หยุดตรงนี้ รีเพลย์จะไม่เล่นต่อจนกว่าคำตอบจะถูกหรือเปิดดูเฉลย คำใบ้ที่ 2 มีวิธีทำทั้งหมดแล้ว ลองส่งคำตอบ',
    pausedBoxEarlyOpen: 'หยุดก่อนถึงส่วนที่ค่าในกรอบสี่เหลี่ยมมีผล รีเพลย์จะไม่เล่นต่อจนกว่าคำตอบจะถูกหรือเปิดดูเฉลย คำใบ้ที่ 2 มีวิธีทำทั้งหมดแล้ว ลองส่งคำตอบ',
    pauseRuleBoxOpen: 'รีเพลย์แสดงเฉพาะสิ่งที่อยู่บนกระดาษแล้ว และหยุดที่กรอบสี่เหลี่ยมจนกว่าคำตอบจะถูกหรือเปิดดูเฉลย',
    workedBoxLine: 'บรรทัด {n} เมื่อเติมค่าในกรอบแล้ว:',
    misprintOne: 'ข้อสอบพิมพ์ผิด: บรรทัด {lines} พิมพ์ว่า “{printed}” ซึ่งไม่ใช่ภาษา C โปรแกรมอ่านเป็น “{intended}”',
    misprintMany: 'ข้อสอบพิมพ์ผิด: บรรทัด {lines} พิมพ์ว่า “{printed}” ซึ่งไม่ใช่ภาษา C โปรแกรมอ่านแต่ละที่เป็น “{intended}”',
    gridDet: 'ค่าดีเทอร์มิแนนต์', gridSum: 'ผลรวมของตัวเลขทั้งหมด', gridCentreLetter: 'ตัวอักษรที่อยู่ตรงกลาง',
    gridCentreNumber: 'ตัวเลขที่อยู่ตรงกลาง', gridCount: 'จำนวนตัว {text}',
    answerLabelGrid: 'ตอบทุกข้อย่อย', answerHelpGrid: 'แต่ละช่องเขียนจำนวนเต็มหนึ่งจำนวน หรือตัวอักษรหนึ่งตัว', checkGrid: 'คำตอบ {name} ถูกต้อง',
    answerHelpGridLetter: 'ตัวอักษรต้องตรงกับที่โปรแกรมพิมพ์ ตัวพิมพ์ใหญ่กับตัวพิมพ์เล็กถือว่าต่างกัน',
    markSchemeGrid: 'ได้ {points} เมื่อทุกคำตอบถูกต้อง เหมือนข้อสอบจริง ตรวจเฉพาะช่องคำตอบ ส่วนพื้นที่ทดมีไว้ช่วยคิด',
    workedGrid: 'คำตอบแต่ละข้อจากสิ่งที่โปรแกรมพิมพ์:',
    answerLabelProduct: 'เขียน {name} ช่องละหนึ่งจำนวน', answerHelpProduct: 'แต่ละช่องคือสมาชิกหนึ่งตัวของ {name} เขียนเป็นจำนวนเต็มหนึ่งจำนวน',
    matrixCell: '{name} แถวที่ {row} หลักที่ {column}', checkProductRow: 'แถวที่ {n} ของ {name} ถูกต้อง',
    markSchemeProduct: 'ได้ {points} เมื่อทุกแถวถูกต้อง เหมือนข้อสอบจริง ตรวจเฉพาะช่องคำตอบ ส่วนพื้นที่ทดมีไว้ช่วยคิด',
    workedProduct: 'ตารางสองชุดที่โปรแกรมพิมพ์ และผลคูณของทั้งสอง:',
    goalTitle: 'โปรแกรมต้องพิมพ์:',
    answerLabelBoxes: 'ต้องเติมอะไรในแต่ละกรอบ?',
    answerHelpBoxes: 'เขียนค่าที่ต้องเติมกรอบละหนึ่งค่า ไม่ต้องเขียนเครื่องหมาย ; ต่อท้าย',
    answerHelpBoxChar: 'ตัวอักษร จะใส่ในเครื่องหมายคำพูดเดี่ยวหรือไม่ก็ได้ หรือรหัสของตัวอักษรนั้น',
    answerHelpBoxNumber: 'จำนวนเต็ม',
    checkBoxesFirst: 'ค่าของ {var} ทำให้พิมพ์ตัวอักษรตัวแรกได้ถูกต้อง', checkBoxesStep: 'ค่าของ {a} และ {b} ทำให้ได้ตัวอักษรตัวถัดไปถูกต้องทุกตัว',
    markSchemeBoxes: 'ได้ {points} เมื่อค่าที่เติมให้ตัวอักษรตัวแรก และระยะจากตัวอักษรหนึ่งไปยังตัวถัดไปตรงกับที่ผลลัพธ์แสดง ค่าที่ทำแบบนี้ได้มีหลายชุด และทุกชุดนับว่าถูก ยกเว้นค่าที่ใช้ได้เพียงเพราะค่าวนกลับ (ตัวแปรชนิด char เก็บค่าได้แค่ 256 ค่า) เหมือนข้อสอบจริง ตรวจเฉพาะช่องคำตอบ ส่วนพื้นที่ทดมีไว้ช่วยคิด',
    boxesWrap: 'ค่าที่เติมทำให้ {a} - {b} = {value} แต่ {first} เก็บค่าได้แค่ 256 ค่า คอมไพเลอร์นี้จึงวนค่ากลับมา ระยะ {value} จึงเลื่อนตัวอักษรได้เท่ากับระยะที่ถูกพอดี ผลแบบนี้ขึ้นกับคอมไพเลอร์ ให้ใช้ระยะที่ตัวอักษรเลื่อนไปจริง',
    boxesWrapFirst: 'ค่าในกรอบของ {first} คือ {value} แต่ {first} เก็บค่าได้แค่ 256 ค่า คอมไพเลอร์นี้จึงวนค่ากลับมาเป็นตัวอักษรตัวแรกพอดี ผลแบบนี้ขึ้นกับคอมไพเลอร์ ให้ใช้ตัวอักษรนั้นเอง หรือรหัสของตัวอักษรนั้น (0 ถึง 255)',
    boxesOctal: 'ค่าในกรอบของ {var} คือ {value} ภาษา C อ่านตัวเลขที่ขึ้นต้นด้วย 0 เป็นเลขฐาน 8 ดังนั้น {value} คือ {octal} ไม่ใช่ {decimal}',
    boxesOctalBad: 'ค่าในกรอบของ {var} คือ {value} ภาษา C อ่านตัวเลขที่ขึ้นต้นด้วย 0 เป็นเลขฐาน 8 ซึ่งไม่มีเลข 8 และ 9 ภาษา C จึงอ่าน {value} ไม่ได้',
    boxesOctalAdvice: 'ให้เขียนโดยไม่มี 0 นำหน้า',
    workedBoxes: 'บรรทัดที่มีกรอบ เมื่อเติมค่าแล้ว:',
    hiddenNote: 'กรอบสี่เหลี่ยมซ่อนค่าของ {names} ไว้ จนกว่าคำตอบจะถูกหรือเปิดดูเฉลย',
    calcTitle: 'กระดาษทด',
    calcHelp: 'ไม่บังคับ เขียนการคำนวณ เช่น 23 % 4 เพื่อดูคำตอบแบบที่ภาษา C คิด: 7 / 2 ได้ 3 เขียนคำตอบไว้หลัง = เพื่อตรวจ บรรทัดอื่นเป็นโน้ต',
    calcLine: 'บรรทัดที่ {n}', calcAdd: 'เพิ่มบรรทัด', calcRemove: 'ลบบรรทัดสุดท้าย', calcMax: 'กระดาษทดมีที่สำหรับ {n} บรรทัด',
    calcTrue: 'จริง', calcFalse: 'เท็จ', calcRight: 'ถูก', calcWrong: 'ยังไม่ถูก ภาษา C ได้ {value}',
    calcOctal: 'ฐาน 8', calcOverflow: 'เกินที่ int เก็บได้',
    calcOverflowWrapped: 'เกินที่ int เก็บได้ คอมไพเลอร์มักพิมพ์ {wrapped}',
    calcWrongWrapped: 'ยังไม่ถูก เกินที่ int เก็บได้ คอมไพเลอร์มักพิมพ์ {wrapped}', calcWrongOutside: 'ยังไม่ถูก เกินที่ int เก็บได้',
    calcFloat: 'กระดาษทดไม่คิดค่าแบบ float เพราะบทเรียนใช้ int และ double',
    calcPasteCut: 'ข้อความที่วางบางส่วนใส่ไม่ลง',
    calcWholeDivision: 'อ่าน ÷ เป็น / ของภาษา C จำนวนเต็มหารกันแล้วตัดเศษทิ้ง',
    calcConversion: 'เกินที่ชนิดข้อมูลนี้เก็บได้ ภาษา C ไม่กำหนดว่าผลลัพธ์เป็นเท่าไร',
    calcDivideByZero: 'หารด้วย 0 แล้วภาษา C ไม่ได้ตัวเลขที่ใช้คิดต่อ', calcModuloDouble: 'ภาษา C ใช้ % ได้กับค่า int เท่านั้น (7 ได้ แต่ 7.0 ไม่ได้)',
    calcOctalDigit: 'จำนวนเต็มที่เขียนขึ้นต้นด้วย 0 เช่น 010 คือเลขฐาน 8 ในภาษา C ซึ่งใช้ได้แค่เลข 0 ถึง 7', calcCharLiteral: "ใส่ตัวอักษรหรือสัญลักษณ์ 1 ตัวใน ' ' เช่น 'A'",
    calcShiftRange: 'เลื่อนบิตได้ 0 ถึง 31 เท่านั้น', calcUnsupported: 'กระดาษทดยังคิดแบบนี้ไม่ได้', calcIncomplete: 'การคำนวณยังไม่ครบ',
    calcTimesSign: 'ภาษา C ใช้ * เป็นเครื่องหมายคูณ', calcDecrement: 'ภาษา C อ่าน -- หรือ ++ เป็นเครื่องหมายเดียวที่เพิ่มหรือลดค่าตัวแปรทีละ 1 ให้เขียนแบบ 5 - -3 หรือ 3 + +4',
    calcSays: 'บรรทัดที่ {n}: {result}',
  },
} as const;

/** Replay narration, one sentence per step, filled from the trace. {hl} and {lhs} are code. */
export const narrationCopy = {
  en: {
    decl: 'Line {line}: {hl} makes new boxes.', init: 'Line {line}: {hl} puts {new} in {var}.',
    condTrue: 'Line {line}: is {hl}? {filled} is true, so round {round} runs.', condFalse: 'Line {line}: is {hl}? {filled} is false, so the loop ends.',
    update: 'Line {line}: {hl} changes {var} from {old} to {new}.', assign: 'Line {line}: {lhs} = {filled} = {new}.',
    out: 'Line {line}: printf prints {text} on the screen.', wait: 'Line {line}: {hl} waits for a key. It prints nothing.',
    // Used instead of out when the printed text has a space (shown as ·).
    outSpaces: 'Line {line}: printf prints {text} on the screen (each · is one space).',
    outPy: 'Line {line}: print prints {text} on the screen.', outSpacesPy: 'Line {line}: print prints {text} on the screen (each · is one space).',
    jumpContinue: 'Line {line}: continue skips the rest of this round and goes back to the loop check on line {loop}.',
    jumpBreak: 'Line {line}: break leaves the loop on line {loop} at once.', jumpPass: 'Line {line}: pass does nothing.',
    // Checks other than the table's loop (lesson.conditions). {then}/{else} are the pieces below. Another loop
    // counts passes ("pass 2"), so "round" always means the table's own loop.
    loopTrue: 'Line {line}: is {hl}? {filled} is true, so this loop runs pass {round}.',
    loopFalse: 'Line {line}: is {hl}? {filled} is false, so this loop ends.',
    ifTrue: 'Line {line}: is {hl}? {filled} is true, so {then}.', ifFalse: 'Line {line}: is {hl}? {filled} is false, so {then}.',
    ifFalseElse: 'Line {line}: is {hl}? {filled} is false, so {then} and {else}.',
    checkTrue: 'Line {line}: is {hl}? {filled} is true.', checkFalse: 'Line {line}: is {hl}? {filled} is false.',
    runsOne: 'line {n} runs', runsMany: 'lines {from}–{to} run', skipOne: 'line {n} is skipped', skipMany: 'lines {from}–{to} are skipped',
    // E8: lhs op= rhs, read as what it means ({rhs} and {filled} are bracketed when the right side has more than one operand).
    compound: 'Line {line}: {hl} means {lhs} = {lhs} {op} {rhs}, so {lhs} = {old} {op} {filled} = {new}.',
    // E8: added after a body step that changes the table loop's own variable (a body x++), when the loop's update still runs.
    bodyUpdate: 'The loop’s own {own} on line {ownLine} still runs, before the loop checks again.',
    // E13 bands (table.outer): the table's loop is false for this pass of the outer loop only.
    condFalseInner: 'Line {line}: is {hl}? {filled} is false, so this pass of the inner loop ends for {outerVar} = {outer}.',
    // E21: a step that gives a boxed variable a value the replay hides (box.ts maskBoxes) says so, never the value.
    hidden: 'Line {line}: {hl} changes {var}. Like the boxes in the code, its value stays hidden until your answer is right or shown.',
  },
  th: {
    decl: 'บรรทัด {line}: {hl} สร้างกล่องใหม่', init: 'บรรทัด {line}: {hl} ใส่ {new} ลงใน {var}',
    condTrue: 'บรรทัด {line}: {hl} หรือไม่? {filled} เป็นจริง จึงทำรอบที่ {round}', condFalse: 'บรรทัด {line}: {hl} หรือไม่? {filled} เป็นเท็จ ลูปจึงจบ',
    update: 'บรรทัด {line}: {hl} เปลี่ยน {var} จาก {old} เป็น {new}', assign: 'บรรทัด {line}: {lhs} = {filled} = {new}',
    out: 'บรรทัด {line}: printf พิมพ์ {text} ออกทางหน้าจอ', wait: 'บรรทัด {line}: {hl} รอให้กดปุ่ม ไม่ได้พิมพ์อะไร',
    outSpaces: 'บรรทัด {line}: printf พิมพ์ {text} ออกทางหน้าจอ (· แต่ละจุดคือช่องว่าง 1 ช่อง)',
    outPy: 'บรรทัด {line}: print พิมพ์ {text} ออกทางหน้าจอ', outSpacesPy: 'บรรทัด {line}: print พิมพ์ {text} ออกทางหน้าจอ (· แต่ละจุดคือช่องว่าง 1 ช่อง)',
    jumpContinue: 'บรรทัด {line}: continue ข้ามส่วนที่เหลือของรอบนี้ แล้วกลับไปเช็กเงื่อนไขของลูปที่บรรทัด {loop}',
    jumpBreak: 'บรรทัด {line}: break ออกจากลูปที่บรรทัด {loop} ทันที', jumpPass: 'บรรทัด {line}: pass ไม่ทำอะไรเลย',
    loopTrue: 'บรรทัด {line}: {hl} หรือไม่? {filled} เป็นจริง ลูปนี้จึงวนครั้งที่ {round}',
    loopFalse: 'บรรทัด {line}: {hl} หรือไม่? {filled} เป็นเท็จ ลูปนี้จึงจบ',
    ifTrue: 'บรรทัด {line}: {hl} หรือไม่? {filled} เป็นจริง จึง{then}', ifFalse: 'บรรทัด {line}: {hl} หรือไม่? {filled} เป็นเท็จ จึง{then}',
    ifFalseElse: 'บรรทัด {line}: {hl} หรือไม่? {filled} เป็นเท็จ จึง{then} แล้ว{else}',
    checkTrue: 'บรรทัด {line}: {hl} หรือไม่? {filled} เป็นจริง', checkFalse: 'บรรทัด {line}: {hl} หรือไม่? {filled} เป็นเท็จ',
    runsOne: 'ทำบรรทัด {n}', runsMany: 'ทำบรรทัด {from}–{to}', skipOne: 'ข้ามบรรทัด {n}', skipMany: 'ข้ามบรรทัด {from}–{to}',
    compound: 'บรรทัด {line}: {hl} คือ {lhs} = {lhs} {op} {rhs} จึงได้ {lhs} = {old} {op} {filled} = {new}',
    bodyUpdate: 'ส่วน {own} ของลูปเองในบรรทัด {ownLine} ก็ยังทำงานตามปกติ ก่อนที่ลูปจะตรวจเงื่อนไขครั้งถัดไป',
    condFalseInner: 'บรรทัด {line}: {hl} หรือไม่? {filled} เป็นเท็จ ลูปด้านในสำหรับ {outerVar} = {outer} จึงจบ',
    hidden: 'บรรทัด {line}: {hl} เปลี่ยนค่าของ {var} ค่านี้ซ่อนไว้เหมือนค่าในกรอบสี่เหลี่ยม จนกว่าคำตอบจะถูกหรือเปิดดูเฉลย',
  },
} as const;

/**
 * E3 event rows (TraceTable.rowsWhen): the player's round wording, as rows. Each has the same {placeholders} as the
 * text it replaces, plus {when} ("line 8 is true", "line 11 or 13 is true"), filled from the row checks.
 */
export const rowCopy: Record<Locale, Partial<Record<PlayerCopyKey, string>>> = {
  en: {
    round: 'Row {n}', roundStart: 'when {when}', roundEnd: 'at the end of the row',
    workingHelp: 'Optional, like the spare space on the paper. Write one row for each pass of the loop where {when}, in order. Each column is one line of the loop: write the value that line leaves in its box.',
    workingCaption: 'Working space: one row for each pass of the loop where {when}',
    watchExample: 'Watch row 1 (free)', addRound: 'Add a row', removeRound: 'Remove the last row', maxRounds: 'The sheet has room for {n} rows.',
    diffWrong: 'Row {round}, column “{column}”: your paper says {mine}. The replay stops just before line {line}.',
    diffEmpty: 'Row {round}, column “{column}” is empty on your paper. The replay stops just before line {line}.',
    diffMissing: 'Your paper has {rows} rows. The replay stops after your last row, just before line {line}. What happens next?',
    diffExtra: 'Your paper has an extra row, row {round}, which the computer never makes. Look again at the check on line {line}.',
    diffBlank: 'Your working space is empty after the example. Fill it in row by row and hand in again: the replay then stops where your paper and the computer first differ.',
    watchRound: 'Watch up to the end of row {round}', nextRound: 'Next row', sliderText: 'Step {n}, line {line}, row {round}',
    roundNow: 'Row {round} · {var} = {value}', pausedExample: 'The free replay covers the example row. Hint 1 opens more.',
    paperVsComputer: 'Your paper vs the computer: {same} of {rows} rows match.',
    paperVsComputerPart: 'Your paper vs the computer’s first {rows} rows: {same} of {rows} match. The computer made {total} rows in all.',
    diffBoxEarly: 'Your working space matches the computer up to here; the rows after it are not compared. The replay goes no further, so that it never gives away the value in the box. Use your table to work out the box.',
    diffBoxEarlyOpen: 'Your working space matches the computer up to here; the rows after it are not compared. The replay goes no further until your answer is right or shown; hint 2 has the full solution.',
    watchRoundCut: 'Watch until just before row {round} ends',
    pausedExampleCut: 'The free replay stops just before the example row ends. Hint 1 opens more.',
    diffMissingInside: 'Your paper has {rows} rows. The replay stops just before your last row ends, before line {line}, which gives the next row its value. What happens next?',
    diffWrongEarly: 'Row {round}, column “{column}”: your paper says {mine}. The replay stops before row {round} starts, just before line {line}, which gives this column its value.',
    diffEmptyEarly: 'Row {round}, column “{column}” is empty on your paper. The replay stops before row {round} starts, just before line {line}, which gives this column its value.',
  },
  th: {
    round: 'แถวที่ {n}', roundStart: 'เมื่อ{when}', roundEnd: 'ตอนจบแถว',
    workingHelp: 'ไม่บังคับ เหมือนพื้นที่ว่างในกระดาษข้อสอบ เขียนหนึ่งแถวต่อการวนลูปหนึ่งครั้ง เฉพาะครั้งที่{when} เรียงตามลำดับ แต่ละคอลัมน์คือหนึ่งบรรทัดในลูป ให้เขียนค่าที่บรรทัดนั้นใส่ไว้ในกล่อง',
    workingCaption: 'พื้นที่ทด: หนึ่งแถวต่อการวนลูปหนึ่งครั้ง เฉพาะครั้งที่{when}',
    watchExample: 'ดูแถวที่ 1 (ฟรี)', addRound: 'เพิ่มแถว', removeRound: 'ลบแถวสุดท้าย', maxRounds: 'กระดาษมีที่สำหรับ {n} แถว',
    diffWrong: 'แถวที่ {round} คอลัมน์ “{column}”: ในกระดาษเขียนว่า {mine} รีเพลย์จะหยุดก่อนบรรทัด {line}',
    diffEmpty: 'แถวที่ {round} คอลัมน์ “{column}” ยังว่างอยู่ในกระดาษ รีเพลย์จะหยุดก่อนบรรทัด {line}',
    diffMissing: 'ในกระดาษมี {rows} แถว รีเพลย์จะหยุดหลังแถวสุดท้ายในกระดาษ ก่อนบรรทัด {line} ต่อจากนั้นจะเกิดอะไรขึ้น?',
    diffExtra: 'ในกระดาษมีแถวที่คอมพิวเตอร์ไม่ได้ทำ (แถวที่ {round}) ลองดูการตรวจเงื่อนไขในบรรทัด {line} อีกครั้ง',
    diffBlank: 'พื้นที่ทดยังว่างหลังแถวตัวอย่าง ลองเขียนทีละแถวแล้วส่งอีกครั้ง รีเพลย์จะหยุดตรงจุดแรกที่กระดาษต่างจากคอมพิวเตอร์',
    watchRound: 'ดูรีเพลย์ถึงจบแถวที่ {round}', nextRound: 'แถวถัดไป', sliderText: 'ขั้นที่ {n} บรรทัด {line} แถวที่ {round}',
    roundNow: 'แถวที่ {round} · {var} = {value}', pausedExample: 'รีเพลย์ฟรีแสดงเฉพาะแถวตัวอย่าง คำใบ้ที่ 1 จะเปิดเพิ่ม',
    paperVsComputer: 'กระดาษเทียบกับคอมพิวเตอร์: ตรงกัน {same} จาก {rows} แถว',
    paperVsComputerPart: 'กระดาษเทียบกับ {rows} แถวแรกของคอมพิวเตอร์: ตรงกัน {same} จาก {rows} แถว คอมพิวเตอร์ทำทั้งหมด {total} แถว',
    diffBoxEarly: 'พื้นที่ทดตรงกับคอมพิวเตอร์ถึงตรงนี้แล้ว ส่วนแถวหลังจากนี้ยังไม่ได้เทียบ รีเพลย์จะไม่เล่นต่อจากนี้ เพื่อไม่ให้บอกค่าในกรอบสี่เหลี่ยม ลองใช้ตารางในพื้นที่ทดหาค่าในกรอบเอง',
    diffBoxEarlyOpen: 'พื้นที่ทดตรงกับคอมพิวเตอร์ถึงตรงนี้แล้ว ส่วนแถวหลังจากนี้ยังไม่ได้เทียบ รีเพลย์จะไม่เล่นต่อจากนี้จนกว่าคำตอบจะถูกหรือเปิดดูเฉลย คำใบ้ที่ 2 มีวิธีทำทั้งหมดแล้ว',
    watchRoundCut: 'ดูรีเพลย์จนเกือบจบแถวที่ {round}',
    pausedExampleCut: 'รีเพลย์ฟรีหยุดก่อนจบแถวตัวอย่างเล็กน้อย คำใบ้ที่ 1 จะเปิดเพิ่ม',
    diffMissingInside: 'ในกระดาษมี {rows} แถว รีเพลย์จะหยุดก่อนจบแถวสุดท้ายในกระดาษเล็กน้อย ก่อนบรรทัด {line} ซึ่งให้ค่ากับแถวถัดไป ต่อจากนั้นจะเกิดอะไรขึ้น?',
    diffWrongEarly: 'แถวที่ {round} คอลัมน์ “{column}”: ในกระดาษเขียนว่า {mine} รีเพลย์จะหยุดก่อนเริ่มแถวที่ {round} ก่อนบรรทัด {line} ซึ่งให้ค่ากับคอลัมน์นี้',
    diffEmptyEarly: 'แถวที่ {round} คอลัมน์ “{column}” ยังว่างอยู่ในกระดาษ รีเพลย์จะหยุดก่อนเริ่มแถวที่ {round} ก่อนบรรทัด {line} ซึ่งให้ค่ากับคอลัมน์นี้',
  },
};
/**
 * E15 sequential loops (TraceTable.then): rows, as rowCopy, but one row for each pass of each loop in turn (loopsCopy),
 * or, with event rows as well, for each pass where {when} (loopsRowsCopy). Applied over rowCopy.
 */
export const loopsCopy: Record<Locale, Partial<Record<PlayerCopyKey, string>>> = {
  en: {
    roundStart: 'at the start of the row',
    workingHelp: 'Optional, like the spare space on the paper. The loops run one after another: write one row for each pass of each loop, in the order they run. A column marked with a loop is filled only in that loop’s rows; leave it blank in the others.',
    workingCaption: 'Working space: one row for each pass of each loop, in order',
  },
  th: {
    roundStart: 'ตอนเริ่มแถว',
    workingHelp: 'ไม่บังคับ เหมือนพื้นที่ว่างในกระดาษข้อสอบ ลูปทำงานต่อกันทีละลูป ให้เขียนหนึ่งแถวต่อการวนหนึ่งครั้งของแต่ละลูป เรียงตามลำดับที่ทำงาน คอลัมน์ที่ระบุลูปไว้ให้เขียนเฉพาะในแถวของลูปนั้น ส่วนแถวอื่นเว้นว่างไว้',
    workingCaption: 'พื้นที่ทด: หนึ่งแถวต่อการวนหนึ่งครั้งของแต่ละลูป เรียงตามลำดับ',
  },
};
export const loopsRowsCopy: Record<Locale, Partial<Record<PlayerCopyKey, string>>> = {
  en: {
    workingHelp: 'Optional, like the spare space on the paper. The loops run one after another: write one row for each pass where {when}, in the order they run. A column marked with a loop is filled only in that loop’s rows; leave it blank in the others.',
    workingCaption: 'Working space: one row for each pass where {when}, loop after loop',
  },
  th: {
    workingHelp: 'ไม่บังคับ เหมือนพื้นที่ว่างในกระดาษข้อสอบ ลูปทำงานต่อกันทีละลูป ให้เขียนหนึ่งแถวต่อการวนหนึ่งครั้ง เฉพาะครั้งที่{when} เรียงตามลำดับที่ทำงาน คอลัมน์ที่ระบุลูปไว้ให้เขียนเฉพาะในแถวของลูปนั้น ส่วนแถวอื่นเว้นว่างไว้',
    workingCaption: 'พื้นที่ทด: หนึ่งแถวต่อการวนหนึ่งครั้ง เฉพาะครั้งที่{when} ทีละลูป',
  },
};
/** E16 sets answers (TraceLesson.answer): the player's words about the answer box speak of sets, not printed text. */
export const setsCopy: Record<Locale, Partial<Record<PlayerCopyKey, string>>> = {
  en: {
    instruction: 'Practise this written question by hand, like the real test. Trace it in the working space (or on your own paper), then write each set the question asks for in the answer box.',
    notYet: 'Not yet: at least one set is different.',
  },
  th: {
    instruction: 'ฝึกทำข้อสอบข้อเขียนข้อนี้ด้วยมือเหมือนสอบจริง ไล่โค้ดในพื้นที่ทด (หรือบนกระดาษของตัวเอง) แล้วเขียนแต่ละเซตที่โจทย์ถามลงในช่องคำตอบ',
    notYet: 'ยังไม่ใช่: มีอย่างน้อยหนึ่งเซตที่ยังไม่ตรง',
  },
};
/** E17 number answers (TraceLesson.answer 'blank' / 'printed-sum'): the answer box asks for one number, not printed text. */
export const boxCopy: Record<Locale, Partial<Record<PlayerCopyKey, string>>> = {
  en: {
    instruction: 'Practise this written question by hand, like the real test. The box in the code hides one value: trace the program in the working space (or on your own paper) to work it out, then write it in the answer box.',
    notYet: 'Not yet: that is not the value in the box.',
  },
  th: {
    instruction: 'ฝึกทำข้อสอบข้อเขียนข้อนี้ด้วยมือเหมือนสอบจริง กรอบสี่เหลี่ยมในโค้ดซ่อนค่าไว้หนึ่งค่า ไล่โค้ดในพื้นที่ทด (หรือบนกระดาษของตัวเอง) เพื่อหาค่านั้น แล้วเขียนลงในช่องคำตอบ',
    notYet: 'ยังไม่ใช่: ค่าในกรอบสี่เหลี่ยมไม่ใช่ค่านี้',
  },
};
export const sumCopy: Record<Locale, Partial<Record<PlayerCopyKey, string>>> = {
  en: {
    instruction: 'Practise this written question by hand, like the real test. Trace it in the working space (or on your own paper), then write the sum the question asks for in the answer box.',
    notYet: 'Not yet: the sum is different.',
  },
  th: {
    instruction: 'ฝึกทำข้อสอบข้อเขียนข้อนี้ด้วยมือเหมือนสอบจริง ไล่โค้ดในพื้นที่ทด (หรือบนกระดาษของตัวเอง) แล้วเขียนผลรวมที่โจทย์ถามลงในช่องคำตอบ',
    notYet: 'ยังไม่ใช่: ผลรวมยังไม่ตรง',
  },
};
/** E19 grid answers: the answer box asks for each part's value, not printed text. */
export const gridCopy: Record<Locale, Partial<Record<PlayerCopyKey, string>>> = {
  en: {
    instruction: 'Practise this written question by hand, like the real test. Trace it in the working space (or on your own paper) to find what it prints, then answer each part in the answer box.',
    notYet: 'Not yet: at least one answer is different.',
  },
  th: {
    instruction: 'ฝึกทำข้อสอบข้อเขียนข้อนี้ด้วยมือเหมือนสอบจริง ไล่โค้ดในพื้นที่ทด (หรือบนกระดาษของตัวเอง) เพื่อหาสิ่งที่โปรแกรมพิมพ์ แล้วตอบทุกข้อย่อยในช่องคำตอบ',
    notYet: 'ยังไม่ใช่: มีอย่างน้อยหนึ่งคำตอบที่ยังไม่ตรง',
  },
};
/** E20 product answers: the answer box asks for the product of the two printed grids, one number per box. */
export const productCopy: Record<Locale, Partial<Record<PlayerCopyKey, string>>> = {
  en: {
    instruction: 'Practise this written question by hand, like the real test. Trace it in the working space (or on your own paper) to find the two grids it prints, then write their product in the answer box.',
    notYet: 'Not yet: at least one row is different.',
  },
  th: {
    instruction: 'ฝึกทำข้อสอบข้อเขียนข้อนี้ด้วยมือเหมือนสอบจริง ไล่โค้ดในพื้นที่ทด (หรือบนกระดาษของตัวเอง) เพื่อหาตารางสองชุดที่โปรแกรมพิมพ์ แล้วเขียนผลคูณของทั้งสองลงในช่องคำตอบ',
    notYet: 'ยังไม่ใช่: มีอย่างน้อยหนึ่งแถวที่ยังไม่ตรง',
  },
};
/** E21 boxes answers: the answer box asks for what each box in the code must hold. */
export const boxesCopy: Record<Locale, Partial<Record<PlayerCopyKey, string>>> = {
  en: {
    instruction: 'Practise this written question by hand, like the real test. Trace it in the working space (or on your own paper) to work out what each box must hold, then write it in the answer box.',
    notYet: 'Not yet: at least one box is different.',
  },
  th: {
    instruction: 'ฝึกทำข้อสอบข้อเขียนข้อนี้ด้วยมือเหมือนสอบจริง ไล่โค้ดในพื้นที่ทด (หรือบนกระดาษของตัวเอง) เพื่อหาว่าแต่ละกรอบต้องมีค่าเท่าใด แล้วเขียนลงในช่องคำตอบ',
    notYet: 'ยังไม่ใช่: มีอย่างน้อยหนึ่งกรอบที่ยังไม่ตรง',
  },
};
const answerCopy = { sets: setsCopy, blank: boxCopy, 'printed-sum': sumCopy, grid: gridCopy, product: productCopy, boxes: boxesCopy } as const;
/** E19: a grid part as the learner reads it: "2.1 the determinant", or just "the letter in the centre" when the paper gives no number. */
export function gridPartName(locale: Locale, part: GridAnswer['parts'][number]): string {
  const t = traceCopy[locale]; const ask = part.ask;
  const text = ask.of === 'det' ? t.gridDet : ask.of === 'sum' ? t.gridSum : ask.of === 'count' ? t.gridCount.replace('{text}', ask.text)
    : ask.what === 'number' ? t.gridCentreNumber : t.gridCentreLetter;
  return part.label ? `${part.label} ${text}` : text;
}
/**
 * E18: the notes under the code for a paper's misprints, one for each printed text and its reading: "Misprint on the
 * paper: lines 10 and 12 print “= =”, which is not C. The program reads each as “==”." Empty without misprints.
 */
export function misprintNotes(locale: Locale, misprints: readonly Misprint[] = []): string[] {
  const groups = new Map<string, Misprint[]>();
  for (const misprint of misprints) {
    const key = JSON.stringify([misprint.printed, misprint.intended]);
    groups.set(key, [...(groups.get(key) ?? []), misprint]);
  }
  return [...groups.values()].map(group => {
    const numbers = group.map(misprint => String(misprint.line));
    const and = locale === 'en' ? ' and ' : ' และ ';
    const lines = numbers.length > 1 ? `${numbers.slice(0, -1).join(locale === 'en' ? ', ' : ' ')}${and}${numbers.at(-1)}` : numbers[0];
    const values: Record<string, string> = { lines, printed: group[0].printed, intended: group[0].intended };
    return (numbers.length > 1 ? traceCopy[locale].misprintMany : traceCopy[locale].misprintOne).replace(/\{(\w+)\}/g, (all, key: string) => values[key] ?? all);
  });
}
/**
 * E21: names as one list: "ch", "m and j", "ch, m and j" / "ch", "m และ j", "ch, m และ j". Thai keeps the commas too, so
 * each name stays its own code (Prose: "ch m" would read as one piece of code).
 */
export function nameList(locale: Locale, names: readonly string[]): string {
  return names.length > 1 ? `${names.slice(0, -1).join(', ')}${locale === 'en' ? ' and ' : ' และ '}${names.at(-1)}` : names[0] ?? '';
}
/** Line numbers as one list: "8", "11 or 13", "8, 9 or 11" / "8", "11 หรือ 13", "8 9 หรือ 11". */
export function lineList(locale: Locale, lines: readonly number[]): string {
  const numbers = [...new Set(lines)].map(String);
  return numbers.length > 1 ? `${numbers.slice(0, -1).join(locale === 'en' ? ', ' : ' ')}${locale === 'en' ? ' or ' : ' หรือ '}${numbers.at(-1)}` : numbers[0] ?? '';
}
/**
 * {when} for rowCopy: "line 8 is true", "line 11 or 13 is true", "line 8, 9 or 11 is true" / "บรรทัด 8 เป็นจริง",
 * "บรรทัด 11 หรือ 13 เป็นจริง", "บรรทัด 8 9 หรือ 11 เป็นจริง". "line" is said once, so a narrow column header stays short.
 */
export function whenText(locale: Locale, lines: readonly number[]): string {
  const list = lineList(locale, lines);
  return locale === 'en' ? `line ${list} is true` : `บรรทัด ${list} เป็นจริง`;
}

type Widen<T> = { [K in keyof T]: T[K] extends readonly string[] ? readonly string[] : string };
/** The player copy for one language (EN and TH have the same keys: checked in trace-data.test). */
export type PlayerCopy = Widen<typeof traceCopy.en>;
/**
 * The player copy for one language: with event rows (table.rowsWhen) or sequential loops (table.then, E15) the round
 * wording becomes rows (rowCopy, then loopsCopy or loopsRowsCopy, {when} filled); a sets answer (E16) speaks of sets
 * (setsCopy), a number answer (E17) of the box or the sum (boxCopy, sumCopy); and the lesson's own rewording
 * (TraceLesson.copy) comes last, where it has one.
 */
/** A Python lesson's player texts (fastxpson): the replay was recorded by CPython, and the scratch paper works with Python's rules. */
export const pythonCopy = {
  en: {
    replaySource: 'Recorded from this Python program run with {compiler}. Your browser only replays it.',
    calcHelp: 'Optional. Write any calculation, like 23 % 4, to see its answer the way Python works it out: 7 / 2 is 3.5 and 7 // 2 is 3. Write your own answer after = to check it. Other lines are notes.',
    calcWrong: 'not right: Python gives {value}',
  },
  th: {
    replaySource: 'บันทึกจากโปรแกรม Python นี้ที่รันด้วย {compiler} เบราว์เซอร์แค่เล่นซ้ำเท่านั้น',
    calcHelp: 'ไม่บังคับ เขียนการคำนวณ เช่น 23 % 4 เพื่อดูคำตอบแบบที่ภาษา Python คิด: 7 / 2 ได้ 3.5 และ 7 // 2 ได้ 3 เขียนคำตอบไว้หลัง = เพื่อตรวจ บรรทัดอื่นเป็นโน้ต',
    calcWrong: 'ยังไม่ถูก ภาษา Python ได้ {value}',
  },
} as const satisfies Record<Locale, Partial<Record<keyof typeof traceCopy.en, string>>>;

export function playerCopy(locale: Locale, lesson?: Pick<TraceLesson, 'copy'> & Partial<Pick<TraceLesson, 'table' | 'answer' | 'language'>>): PlayerCopy {
  const checks = lesson?.table?.rowsWhen ?? []; const loops = !!lesson?.table?.then;
  const when = checks.length ? whenText(locale, checks.map(check => check.line)) : '';
  const wording = {
    ...(checks.length || loops ? { ...rowCopy[locale], ...(loops ? (checks.length ? loopsRowsCopy : loopsCopy)[locale] : {}) } : {}),
    ...(lesson?.answer ? answerCopy[lesson.answer.kind][locale] : {}),
    ...(lesson?.language === 'python' ? pythonCopy[locale] : {}),
  };
  const rows = Object.entries(wording).map(([key, text]) => [key, (text ?? '').replace('{when}', when)] as const);
  const own = Object.entries(lesson?.copy ?? {}).flatMap(([key, value]) => (value ? [[key, value[locale]] as const] : []));
  return rows.length || own.length ? { ...traceCopy[locale], ...Object.fromEntries(rows), ...Object.fromEntries(own) } : traceCopy[locale];
}
/**
 * The player copy for the hints open: once hint 2 is open in a lesson whose hint 2 has math (the full solution, ending
 * with the box's value: 2567m Q3's □ = 48), the box texts say that the replay waits for the answer, not that it never
 * gives the value away (Relief's 11:42 P3). The replay's stop does not change.
 */
export function hintCopy(t: PlayerCopy, lesson: Pick<TraceLesson, 'hints'>, hints: number): PlayerCopy {
  if (hints < 2 || !lesson.hints[1].math?.length) return t;
  return { ...t, diffBox: t.diffBoxOpen, diffBoxEarly: t.diffBoxEarlyOpen, diffBoxExtra: t.diffBoxExtraOpen, pausedBox: t.pausedBoxOpen, pausedBoxEarly: t.pausedBoxEarlyOpen, pauseRuleBox: t.pauseRuleBoxOpen };
}
