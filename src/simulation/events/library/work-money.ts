import { clamp } from '../../math';
import { goodOdds } from '../../context';
import type { LifeEventDef } from '../types';
import { employed, option, t, together, working } from './helpers';

/** Library v12: the ordinary questions of work and money, between the dramatic ones. */
export const WORK_MONEY_EVENTS: LifeEventDef[] = [
  {
    id: 'what-others-earn',
    label: 'finding out what others earn',
    category: 'career',
    domain: 'career',
    magnitude: 'minor',
    tone: 'mixed',
    origin: 'circumstance',
    ages: [25, 60],
    attributes: ['confidence', 'ambition'],
    photo: ['work-office', 'work-suit', 'portrait-profile'],
    once: true,
    eligible: (s) => employed(s) && s.yearsInRole >= 2,
    weight: (s) => 0.005 + t(s.traits.ambition) * 0.004,
    scenarios: [
      {
        id: 'the-printer',
        text: (_s, _c, cast) => ({ title: 'A list of salaries is left on the printer', detail: `They only look for a second, which is long enough. ${cast.person('colleague')}, who started two years after them, earns noticeably more.` }),
        dilemma: {
          shape: 'fair-pay',
          prompt: 'What do they do with what they saw?',
          options: [
            option({ id: 'ask', label: 'Ask for a raise', summary: 'Without saying how they know.', possibilities: ['Being paid what they are worth', 'A flat no'], affinity: (s) => t(s.traits.confidence) * 50 + t(s.traits.ambition) * 30, apply: (ctx, r, c) => { const s = ctx.state; const ok = r.chance(goodOdds(0.55, s.traits.luck)); if (ok) s.savings += 4000; s.satisfaction = clamp(s.satisfaction + (ok ? 8 : -6)); s.traits.confidence = clamp(s.traits.confidence + (ok ? 3 : -1)); ctx.emit({ kind: 'outcome', domain: 'career', cause: c, tone: ok ? 'positive' : 'negative', weight: 0.3, title: ok ? 'The gap is closed' : 'The answer is no', detail: ok ? 'A corrected salary and a year of back pay. Their manager looks relieved to have been asked.' : '"It is not the right moment," they are told. They start noticing how often it is not.' }); } }),
            option({ id: 'tell', label: 'Talk to their colleague about it', summary: 'Two people comparing numbers.', possibilities: ['An ally', 'An awkward lift ride'], affinity: (s) => t(s.traits.social) * 50 + t(s.traits.empathy) * 20, effects: { stats: { social: 4, workConflict: 2 } } }),
            option({ id: 'nothing', label: 'Put the list face down and say nothing', summary: 'And think about it every payday.', possibilities: ['A quiet life', 'Resentment'], affinity: (s) => (100 - s.traits.confidence) * 0.6, effects: { stats: { satisfaction: -6, stress: 2 } } }),
          ],
        },
      },
      {
        id: 'job-advert',
        text: () => ({ title: 'Their own job is advertised, for more money', detail: 'Same title, same team, same list of duties. The salary at the bottom of the page is not the same at all.' }),
        dilemma: {
          shape: 'fair-pay',
          prompt: 'How do they answer the advert?',
          options: [
            option({ id: 'apply', label: 'Apply for it', summary: 'Covering letter and all.', possibilities: ['The point being made', 'A manager who does not laugh'], affinity: (s) => t(s.traits.impulsiveness) * 30 + t(s.traits.confidence) * 40, effects: { savings: [1000, 4000], stats: { confidence: 4, workConflict: 5 } } }),
            option({ id: 'look', label: 'Start looking elsewhere', summary: 'If that is the going rate, someone will pay it.', possibilities: ['A better offer', 'Months of interviews'], affinity: (s) => t(s.traits.ambition) * 50, effects: { stats: { motivation: 5, satisfaction: -3 } }, followUps: [{ id: 'lucrative-offer', factor: 1.5, years: 3 }] }),
            option({ id: 'stay', label: 'Remind themselves why they stay', summary: 'Good people, a short walk to work.', possibilities: ['Contentment', 'A nagging sum'], affinity: (s) => t(s.traits.steadiness) * 40 + s.satisfaction * 0.3, effects: { stats: { steadiness: 2 } } }),
          ],
        },
      },
    ],
  },

  {
    id: 'money-between-them',
    label: 'money between two people',
    category: 'financial',
    domain: 'money',
    magnitude: 'minor',
    tone: 'mixed',
    origin: 'circumstance',
    ages: [25, 68],
    attributes: ['thrift', 'attachment'],
    photo: ['relationship-together', 'everyday-coffee', 'relationship-dusk'],
    once: true,
    eligible: (s) => together(s) && s.relationship.years >= 1,
    weight: () => 0.0085,
    scenarios: [
      {
        id: 'hidden-card',
        text: (_s, _c, cast) => ({ title: 'A credit card they did not know about', detail: `The statement is addressed to ${cast.person('partner')}. It is not a fortune, and nothing on it is strange. It is only that nobody mentioned it.` }),
        dilemma: {
          shape: 'trust',
          prompt: 'What do they say about the statement?',
          options: [
            option({ id: 'ask', label: 'Put it on the table and ask', summary: 'Calmly, after dinner.', possibilities: ['An honest evening', 'A longer list of things unsaid'], affinity: (s) => t(s.traits.confidence) * 40 + t(s.traits.empathy) * 30, effects: { savings: [-2500, -800], stats: { quality: 5, stress: 2 } } }),
            option({ id: 'joint', label: 'Suggest doing the money together from now on', summary: 'One spreadsheet, first Sunday of the month.', possibilities: ['Fewer surprises', 'Feeling watched'], affinity: (s) => t(s.traits.discipline) * 40 + t(s.traits.thrift) * 30, effects: { savings: [500, 2500], stats: { quality: 2 } } }),
            option({ id: 'silent', label: 'Put it back where it was', summary: 'Everyone is allowed a secret. Probably.', possibilities: ['It being nothing', 'Checking the post every morning'], affinity: (s) => (100 - s.traits.confidence) * 0.5, effects: { stats: { quality: -4, stress: 4 } } }),
          ],
        },
      },
      {
        id: 'saver-and-spender',
        text: (_s, _c, cast) => ({ title: 'One of them saves and the other lives', detail: `${cast.person('partner')} has found a holiday. They have found the reason they cannot afford it. It is the same conversation as last year, with a different beach.` }),
        dilemma: {
          shape: 'save-or-live',
          prompt: 'How do they settle it this time?',
          options: [
            option({ id: 'book', label: 'Book the holiday', summary: 'They will not remember the balance. They will remember this.', possibilities: ['The best two weeks in years', 'A lean spring'], affinity: (s) => (100 - s.traits.thrift) * 0.6, effects: { savings: [-4500, -2500], stats: { mood: 7, quality: 6, stress: -4 } } }),
            option({ id: 'pots', label: 'Agree on one pot for later and one for now', summary: 'Neither gets everything.', possibilities: ['An end to the argument', 'Arguments about the pots'], affinity: (s) => t(s.traits.discipline) * 40 + t(s.traits.empathy) * 30, effects: { savings: [-800, 800], stats: { quality: 4 } } }),
            option({ id: 'no', label: 'Hold firm', summary: 'Next year, when things are easier.', possibilities: ['Security', 'Next year sounding the same'], affinity: (s) => t(s.traits.thrift) * 60, effects: { savings: [1500, 3500], stats: { quality: -5 } } }),
          ],
        },
      },
    ],
  },

  {
    id: 'work-on-the-side',
    label: 'a second income',
    category: 'financial',
    domain: 'career',
    magnitude: 'minor',
    tone: 'mixed',
    origin: 'circumstance',
    ages: [24, 58],
    attributes: ['discipline', 'ambition'],
    photo: ['work-code', 'city-night', 'everyday-coffee'],
    once: true,
    eligible: employed,
    weight: (s) => 0.005 + (s.debt > 15000 ? 0.004 : 0) + t(s.traits.ambition) * 0.003,
    scenarios: [
      {
        id: 'evening-shifts',
        text: (_s, _c, cast) => ({ title: 'There is evening work if they want it', detail: `${cast.person('friend')} knows someone who needs a reliable person three nights a week. The money is good. The nights are the ones they currently sleep through.` }),
        dilemma: {
          shape: 'time-or-money',
          prompt: 'Do they take the evening work?',
          options: [
            option({ id: 'year', label: 'Take it for a year', summary: 'A fixed end date, circled on the calendar.', possibilities: ['Real savings', 'A year they barely remember'], affinity: (s) => t(s.traits.discipline) * 40 + (s.debt > 15000 ? 35 : 0), effects: { savings: [7000, 12000], stats: { stress: 9, health: -3, social: -5 } } }),
            option({ id: 'winter', label: 'Only until the new year', summary: 'Enough to clear the worst of it.', possibilities: ['Breathing space', 'Being asked to stay on'], affinity: (s) => t(s.traits.thrift) * 50, effects: { savings: [2000, 4000], stats: { stress: 4 } } }),
            option({ id: 'no', label: 'Keep their evenings', summary: 'There is less money, and there is dinner.', possibilities: ['Rest', 'The same balance in June'], affinity: (s) => (100 - s.traits.ambition) * 0.5, effects: { stats: { mood: 3, stress: -2 } } }),
          ],
        },
      },
      {
        id: 'paid-hobby',
        when: (s) => s.interests >= 1,
        text: (_s, _c, cast) => ({ title: 'Someone offers to pay for their hobby', detail: `${cast.fresh()} saw what they made for a friend and wants six, by December, and names a price they would have been embarrassed to ask for.` }),
        dilemma: {
          shape: 'love-or-money',
          prompt: 'Does the hobby become a business?',
          options: [
            option({ id: 'yes', label: 'Say yes, and print some cards', summary: 'Weekends with invoices in them.', possibilities: ['A little business of their own', 'A hobby that feels like work'], affinity: (s) => t(s.traits.ambition) * 40 + t(s.traits.risk) * 20, effects: { savings: [2000, 6000], stats: { confidence: 4, stress: 5 } } }),
            option({ id: 'just-six', label: 'Make the six, and then stop', summary: 'A very good Christmas.', possibilities: ['Pride and pocket money', 'Wondering about it later'], affinity: (s) => t(s.traits.discipline) * 50, effects: { savings: [600, 1500], stats: { mood: 3 } } }),
            option({ id: 'gift', label: 'Give one away and refuse the rest', summary: 'It is the one thing nobody pays them for.', possibilities: ['Something that stays theirs', 'Puzzled friends'], affinity: (s) => t(s.traits.independence) * 40 + t(s.traits.empathy) * 20, effects: { stats: { satisfaction: 4, growth: 3 } } }),
          ],
        },
      },
    ],
  },

  {
    id: 'the-rent',
    label: 'trouble with the rent',
    category: 'financial',
    domain: 'money',
    magnitude: 'notable',
    tone: 'negative',
    origin: 'circumstance',
    ages: [25, 70],
    attributes: ['steadiness', 'thrift'],
    photo: ['city-street', 'architecture-towers', 'rain-window'],
    once: true,
    eligible: (s) => !s.home && s.track !== 'student',
    weight: () => 0.011,
    scenarios: [
      {
        id: 'nothing-gets-fixed',
        text: (_s, _c, cast) => ({ title: 'Nothing in the flat ever gets fixed', detail: `The damp has reached the wardrobe and the boiler works on alternate days. ${cast.fresh()} from the agency has "passed it on" six times since October.` }),
        dilemma: {
          shape: 'put-up-or-push-back',
          prompt: 'What do they do about the damp?',
          options: [
            option({ id: 'claim', label: 'Take the landlord to the housing tribunal', summary: 'Photographs, dates and a thick folder.', possibilities: ['Repairs, and some rent back', 'A bitter few months'], affinity: (s) => t(s.traits.confidence) * 40 + t(s.traits.discipline) * 20, apply: (ctx, r, c) => { const s = ctx.state; const ok = r.chance(goodOdds(0.55, s.traits.luck)); s.savings += ok ? 2500 : -1200; s.stress = clamp(s.stress + (ok ? 2 : 6)); s.growth = clamp(s.growth + 2); ctx.emit({ kind: 'outcome', domain: 'money', cause: c, tone: ok ? 'positive' : 'negative', weight: 0.3, title: ok ? 'The tribunal finds for them' : 'The tribunal finds against them', detail: ok ? 'Three months’ rent back, and a plumber at the door by Thursday.' : 'Not enough evidence, says the letter. The damp has no comment.' }); } }),
            option({ id: 'diy', label: 'Fix what they can themselves', summary: 'A borrowed drill and a Sunday of videos.', possibilities: ['A warm flat and a new skill', 'Paying to improve someone else’s property'], affinity: (s) => t(s.traits.independence) * 40 + t(s.traits.curiosity) * 20, effects: { savings: [-900, -300], stats: { confidence: 3, growth: 3 } } }),
            option({ id: 'move', label: 'Give notice and move further out', summary: 'Dry walls and an extra hour on the train.', possibilities: ['A home that is easier to live in', 'Friends who visit once'], affinity: (s) => t(s.traits.thrift) * 30 + (100 - s.health) * 0.4, effects: { savings: [-1500, -700], stats: { health: 3, stress: -3, social: -4 } } }),
          ],
        },
      },
      {
        id: 'rent-goes-up',
        text: () => ({ title: 'The rent goes up by a fifth', detail: 'One paragraph, second-class post. They read it standing up, with their coat still on, and then do the sum again on the back of the envelope.' }),
        dilemma: {
          shape: 'pay-or-push-back',
          prompt: 'How do they meet the new rent?',
          options: [
            option({ id: 'neighbours', label: 'Knock on every door in the building', summary: 'It turns out everyone got the letter.', possibilities: ['A smaller rise for all', 'A marked card with the landlord'], affinity: (s) => t(s.traits.social) * 50 + t(s.traits.confidence) * 20, effects: { savings: [-600, 0], stats: { social: 7, stress: 3 } } }),
            option({ id: 'lodger', label: 'Let out the small room', summary: 'A stranger’s shampoo in the bathroom.', possibilities: ['The sum adding up', 'An unexpected friend'], affinity: (s) => t(s.traits.thrift) * 40 + (s.savings < 5000 ? 25 : 0), effects: { savings: [1500, 3500], stats: { social: 2, stress: 3 } } }),
            option({ id: 'pay', label: 'Pay it and cut back', summary: 'No fuss, no holiday.', possibilities: ['Staying put', 'The same letter next year'], affinity: (s) => t(s.traits.steadiness) * 50, effects: { savings: [-3000, -1500], stats: { mood: -3 } } }),
          ],
        },
      },
    ],
  },

  {
    id: 'time-off',
    label: 'a question of time off',
    category: 'career',
    domain: 'career',
    magnitude: 'minor',
    tone: 'mixed',
    origin: 'circumstance',
    ages: [28, 63],
    attributes: ['ambition', 'steadiness'],
    photo: ['lake-cabin', 'work-office', 'sea-of-clouds'],
    once: true,
    eligible: (s) => working(s) && s.yearsInRole >= 1,
    weight: (s) => 0.004 + Math.max(0, s.stress - 30) * 0.0001,
    scenarios: [
      {
        id: 'four-days',
        when: employed,
        text: (_s, _c, cast) => ({ title: 'They could work four days a week', detail: `${cast.person('boss')} mentions it almost in passing: a new policy, a fifth less pay, Fridays off. Nobody at their level has asked for it yet.` }),
        dilemma: {
          shape: 'time-or-money',
          prompt: 'Is a free Friday worth a fifth of their pay?',
          options: [
            option({ id: 'four', label: 'Take the Fridays', summary: 'Less money, more week.', possibilities: ['A life with some air in it', 'Five days of work in four'], affinity: (s) => (100 - s.traits.ambition) * 0.5 + s.stress * 0.3, effects: { stats: { stress: -8, health: 3, mood: 5 } }, lasting: [{ key: 'expenses', amount: 4000, years: 3 }] }),
            option({ id: 'summer', label: 'Try it for one summer', summary: 'Twelve Fridays, then decide.', possibilities: ['Finding out', 'A hard September'], affinity: (s) => t(s.traits.curiosity) * 50, effects: { savings: [-2500, -1500], stats: { stress: -4, mood: 4 } } }),
            option({ id: 'five', label: 'Stay on five days', summary: 'Somebody has to be the first. Not them.', possibilities: ['The next step up', 'Emails from people at the lake'], affinity: (s) => t(s.traits.ambition) * 60, effects: { stats: { motivation: 2, stress: 2 } } }),
          ],
        },
      },
      {
        id: 'holiday-call',
        text: (_s, _c, cast) => ({ title: 'Work rings on the second day of the holiday', detail: `The water is warm and the phone is on the towel. ${cast.person('colleague')} would not ring if it were not important. ${cast.person('colleague')} also rang last year.` }),
        dilemma: {
          shape: 'work-or-life',
          prompt: 'Do they pick up?',
          options: [
            option({ id: 'answer', label: 'Answer it', summary: 'Ten minutes. It is never ten minutes.', possibilities: ['A crisis averted', 'A holiday with a laptop in it'], affinity: (s) => t(s.traits.ambition) * 40 + t(s.traits.approval) * 30, effects: { savings: [0, 1500], stats: { stress: 6, family: -3 } } }),
            option({ id: 'message', label: 'Send one message and switch it off', summary: 'Who to ask, and when they are back.', possibilities: ['The world not ending', 'A little guilt by the pool'], affinity: (s) => t(s.traits.discipline) * 50, effects: { stats: { stress: -3, confidence: 2 } } }),
            option({ id: 'sea', label: 'Let it ring and go for a swim', summary: 'It stops eventually. Everything does.', possibilities: ['The best swim of their life', 'A frosty Monday'], affinity: (s) => t(s.traits.independence) * 50, effects: { stats: { mood: 6, stress: -5, workConflict: 4 } } }),
          ],
        },
      },
    ],
  },
];
