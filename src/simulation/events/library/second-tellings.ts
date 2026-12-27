import type { Scenario, TextFn } from '../types';
import { k$ } from './helpers';

/**
 * Library v13: a second telling for archetypes that had only one. A telling
 * changes words, never consequences: it borrows everything else, the options
 * of its question included, from the archetype's first scenario.
 */
interface Telling {
  text: TextFn;
  /** The question in new words, for archetypes whose scenario asks one. */
  prompt?: string;
  /** For words that only fit some lives. */
  when?: Scenario['when'];
}
const say = (title: string, detail: string): TextFn => () => ({ title, detail });

export const SECOND_TELLINGS: Record<string, Telling[]> = {
  fame: [{ text: say('Strangers know their name', 'One interview, clipped and shared, and by Friday people are nodding at them on the train. By spring it is someone else’s turn.') }],
  loneliness: [{ text: say('Nobody to ring', 'Good news arrives on a Tuesday, and they scroll through their contacts twice before putting the phone down.') }],
  'recovery-setback': [{ text: say('One bad week', 'An anniversary, an empty flat, an old number still in the phone. They tell someone the next morning, which is the part that matters.') }],
  'recovery-milestone': [{ text: say('Another year, marked quietly', 'A small coin, a round of applause in a church hall, and home in time for supper.') }],
  'debt-spiral': [{ text: (s) => ({ title: 'The letters they stop opening', detail: `Behind the bread bin is a stack of envelopes with red print. Added up, they come to about ${k$(s.debt)}, and the figure grows whether they look at it or not.` }) }],
  caregiver: [{ text: say('The phone calls start to worry them', 'Their father has asked the same question three times. There is a burnt pan in the sink and a neighbour who has been meaning to ring.') }],
  'family-milestone': [{ text: (_s, _c, r) => ({ title: r.pick(['A wedding in the family', 'Their grandmother turns ninety']), detail: 'Folding chairs, a borrowed speaker, and a photograph for which everyone, just once, looks the right way.' }) }],
  'downturn-pressure': [{ text: (_s, c) => ({ title: c.year.disruption > 0 ? 'Ordinary life is put on hold' : 'Everything costs a little more', detail: c.year.disruption > 0 ? 'Closed shutters, empty diaries, and news they check too often.' : 'The cheaper brand, the colder flat, and a meeting at work to which nobody brings biscuits.' }) }],
  'parental-pressure': [{ text: say('A question with only one right answer', '"And what are your plans?" asks their father, in front of everyone, in the voice he uses when he has already decided.') }],
  'whose-ambition': [{ text: say('A life that looks right on paper', 'Filling in a form, they write down their job and stop. It is exactly what their family hoped for. They try to remember hoping for it themselves.') }],
  'expectations-met': [{ text: say('Their name on the mantelpiece', 'A newspaper cutting, framed, between the wedding photograph and the clock. Nobody mentions it. It has clearly been dusted.') }],
  'inheritance-dispute': [{ text: say('A quarrel over a house', 'Nobody wants to live in it and nobody can bear to sell it. The emails get shorter, and then they come from solicitors.') }],
  'criminal-exploitation': [{ text: say('A favour they cannot refuse', 'First it was holding a bag for an evening. Now there is a time, an address and a reminder of how much they owe.') }],
  disability: [{ text: say('Their body sets new terms', 'Some of what they could do last year they cannot do now, and the doctors have stopped saying "yet". Doorways, stairs and mornings all need new plans.') }],
  adapting: [{ text: say('A life rearranged to fit', 'A lower worktop, a better chair, a friend who no longer asks if they need help but waits to be told. One evening they notice they have not thought about it all day.') }],
  'family-moves': [
    { when: (s) => s.household.structure !== 'foster', text: say('Boxes in the hallway', 'Their height is still marked on the kitchen door. They ask if the door can come too.') },
    { when: (s) => s.household.structure === 'foster', text: say('Another front door', 'A new social worker, a new bus route, and a bedroom where somebody has put a night light without being asked.') },
  ],
  'parental-sacrifice': [{ text: say('The coat that never gets replaced', 'There is money for the football boots and the music lessons. It is years before they work out why their mother always wore the same winter coat.') }],
  'unrequited-love': [{ text: say('A feeling they keep to themselves', 'They learn someone’s coffee order, their bad days, the name of their childhood dog. Then they are asked for advice about somebody else.') }],
  'unexpected-companionship': [{ text: say('Someone to argue with about the crossword', 'It begins with a shared table in a full café. By autumn the table is theirs, and the staff have stopped asking what they want.') }],
  'lottery-win': [{ prompt: 'What does this much money become?', text: (_s, _c, cast) => ({ title: 'Six numbers, all of them right', detail: `The woman in the shop goes quiet, then turns the screen around so that they can read it too: ${k$(cast.money(400000, 1600000))}. They walk home on the wrong side of the street.` }) }],
  'acquisition-offer': [{ prompt: 'What is their answer to the offer?', text: (s) => ({ title: 'An offer for everything they have built', detail: `It comes over a lunch they thought was about something else. A folded piece of paper, with ${k$((s.venture?.value ?? 100000) * 1.6)} written on it, slides past the bread.` }) }],
  'early-retirement-offer': [{ prompt: 'Do they take the package?', text: (_s, _c, cast) => ({ title: 'A letter asks if they would like to stop', detail: `The company is "reshaping". Anyone over fifty who volunteers to go receives ${k$(cast.money(40000, 160000))} and, it is hinted, a party.` }) }],
  'family-business': [{ prompt: 'Do they pick up the keys?', text: (_s, _c, cast) => ({ title: 'The keys to the family business', detail: `Their aunt puts them on the table, next to the cake. The ${cast.pick(['bakery', 'garage', 'nursery', 'boatyard', 'corner shop'])} has fed three generations, and her knees are not what they were.` }) }],
  'grandchild-care': [{ prompt: 'How many of their days do they offer?', text: say('A new baby, and a favour to ask', 'Their son has the cot in the car, which gives the game away. The nursery has no places until next year. Could they manage a few days a week?') }],
  downsizing: [{ prompt: 'Is it time to leave the house?', text: say('They heat rooms nobody uses', 'The gutters want doing, the garden wants a younger back, and there is a bedroom they have not opened since the spring.') }],
  'partner-criminal-links': [{ prompt: 'What do they do about the money behind the business?', text: (_s, _c, cast) => ({ title: 'Money that arrives in the wrong way', detail: `Three payments from three companies at one address, and that address is a car wash. ${cast.person('cofounder')} says not to be naive. Their bank has started asking questions.` }) }],
  'loan-shark': [{ prompt: 'How do they get through the month?', text: (_s, _c, cast) => ({ title: 'A man who can help with money', detail: `${cast.fresh()} never writes anything down. He could do ${k$(cast.money(5000, 15000))} by tonight, he says, and asks, pleasantly, where they live.` }) }],
  'crime-witness': [{ prompt: 'Do they tell the police what they saw?', text: say('They see it from the night bus', 'Two men, a doorway, someone on the ground. Everybody else on the top deck looks at their phone. On the morning news, the police appeal for witnesses and nobody will say aloud which gang it was.') }],
  'first-home-chance': [{ prompt: 'How far do they go for a home of their own?', text: (_s, _c, cast) => ({ title: 'A front door they can picture as theirs', detail: `There is evening sun in the kitchen and a crack in the bath. It is ${k$(cast.money(30000, 70000))} beyond their limit, and another couple is already measuring the windows.` }) }],
};

/** The archetype's scenarios with its second tellings appended. */
export function withSecondTellings(id: string, scenarios: Scenario[]): Scenario[] {
  const first = scenarios[0];
  const told = (SECOND_TELLINGS[id] ?? []).map(({ text, prompt, when }, i): Scenario => ({
    ...first,
    id: `told-${i + 2}`,
    since: 13,
    text,
    ...(when && { when }),
    ...(first.dilemma && { dilemma: { ...first.dilemma, prompt: prompt ?? first.dilemma.prompt } }),
  }));
  return [...scenarios, ...told];
}
