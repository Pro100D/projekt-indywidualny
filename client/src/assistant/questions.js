import { api } from '../api/client.js';
import { formatPrice, plural, todayInputDate } from '../purchases/format.js';
import { dueStatus } from '../reminders/format.js';

const NO_ADDRESS = {
  text: 'Najpierw dodaj adres — każdy zakup jest przypisany do adresu.',
  links: [{ label: 'Adresy', to: '/addresses' }],
};

function needsAddress(answer) {
  return async (ctx) => (ctx.address ? answer(ctx) : NO_ADDRESS);
}

function thingsText(n) {
  return `${n} ${plural(n, 'rzecz', 'rzeczy', 'rzeczy')}`;
}

async function spending({ address }, from, periodLabel, statsLink) {
  const today = todayInputDate();
  const query = new URLSearchParams({ addressId: address._id, from, to: today, today });
  const data = await api(`/stats/summary?${query}`);
  if (data.count === 0) {
    return {
      text: `${periodLabel} pod adresem „${address.label}” nie ma jeszcze żadnych zakupów.`,
      links: [{ label: 'Dodaj zakup', to: '/purchases/new' }],
    };
  }
  const sums = data.totals.map((t) => formatPrice(t.sum, t.currency)).join(' i ');
  return {
    text: `${periodLabel} pod adresem „${address.label}” wydatki wyniosły ${sums} (${thingsText(data.count)}).`,
    links: [{ label: 'Statystyki', to: statsLink }],
  };
}

export const QUESTION_GROUPS = [
  {
    title: 'Twoje dane',
    questions: [
      {
        id: 'spent-year',
        text: 'Ile wyniosły wydatki w tym roku?',
        answer: needsAddress((ctx) => spending(ctx, `${todayInputDate().slice(0, 4)}-01-01`, 'W tym roku', '/stats')),
      },
      {
        id: 'spent-month',
        text: 'Ile wyniosły wydatki w tym miesiącu?',
        answer: needsAddress((ctx) =>
          spending(ctx, `${todayInputDate().slice(0, 7)}-01`, 'W tym miesiącu', '/stats?period=month'),
        ),
      },
      {
        id: 'warranties',
        text: 'Jakie gwarancje niedługo się kończą?',
        answer: needsAddress(async ({ address }) => {
          const query = new URLSearchParams({ status: 'expiring', addressId: address._id, today: todayInputDate() });
          const { counts } = await api(`/warranties?${query}`);
          const n = counts.expiring;
          return {
            text: n
              ? `${n} ${plural(n, 'gwarancja kończy', 'gwarancje kończą', 'gwarancji kończy')} się w ciągu 30 dni (adres „${address.label}”).`
              : `Pod adresem „${address.label}” żadna gwarancja nie kończy się w ciągu 30 dni.`,
            links: [{ label: 'Gwarancje', to: '/warranties' }],
          };
        }),
      },
      {
        id: 'todo',
        text: 'Co mam do zrobienia?',
        answer: needsAddress(async ({ address }) => {
          const { reminders } = await api(`/reminders?addressId=${address._id}&status=upcoming`);
          const count = { overdue: 0, today: 0, soon: 0 };
          for (const r of reminders) {
            const key = dueStatus(r).key;
            if (key in count) count[key] += 1;
          }
          const parts = [];
          if (count.overdue) parts.push(`${count.overdue} po terminie`);
          if (count.today) parts.push(`${count.today} na dziś`);
          if (count.soon) parts.push(`${count.soon} w ciągu tygodnia`);
          const total = count.overdue + count.today + count.soon;
          return {
            text: total
              ? `Masz ${total} ${plural(total, 'przypomnienie', 'przypomnienia', 'przypomnień')}: ${parts.join(', ')}.`
              : 'Na najbliższy tydzień nie masz żadnych przypomnień.',
            links: [{ label: 'Strona główna', to: '/' }],
          };
        }),
      },
      {
        id: 'notifications',
        text: 'Czy mam nowe powiadomienia?',
        answer: async () => {
          const { unreadCount: n } = await api(`/notifications/unread-count?today=${todayInputDate()}`);
          return {
            text: n
              ? `Masz ${n} ${plural(n, 'nieprzeczytane powiadomienie', 'nieprzeczytane powiadomienia', 'nieprzeczytanych powiadomień')}.`
              : 'Nie masz nowych powiadomień.',
            links: [{ label: 'Powiadomienia', to: '/notifications' }],
          };
        },
      },
      {
        id: 'count',
        text: 'Ile mam rzeczy?',
        answer: needsAddress(async ({ address }) => {
          const { total } = await api(`/purchases?addressId=${address._id}&limit=1`);
          return {
            text: total
              ? `Pod adresem „${address.label}” masz ${thingsText(total)}.`
              : `Pod adresem „${address.label}” nie ma jeszcze żadnych rzeczy.`,
            links: [{ label: 'Zakupy', to: '/purchases' }],
          };
        }),
      },
    ],
  },
  {
    title: 'Jak to zrobić?',
    questions: [
      {
        id: 'how-purchase',
        text: 'Jak dodać zakup?',
        answer: async () => ({
          text: 'Kliknij „+ Dodaj zakup” w nagłówku, wpisz nazwę, datę zakupu, cenę i — jeśli jest — koniec gwarancji, a potem „Zapisz”.',
          links: [{ label: 'Dodaj zakup', to: '/purchases/new' }],
        }),
      },
      {
        id: 'how-document',
        text: 'Jak dodać paragon albo fakturę?',
        answer: async () => ({
          text: 'Otwórz zakup na liście i w sekcji „Dokumenty” przeciągnij plik albo kliknij, żeby wybrać go z dysku. Można dodać PDF, JPG lub PNG do 10 MB.',
          links: [{ label: 'Zakupy', to: '/purchases' }],
        }),
      },
      {
        id: 'how-reminder',
        text: 'Jak dodać przypomnienie?',
        answer: async () => ({
          text: 'Otwórz zakup i w sekcji „Przypomnienia” wpisz, o czym przypomnieć, wybierz typ i termin. Dzień przed terminem pojawi się powiadomienie.',
          links: [{ label: 'Zakupy', to: '/purchases' }],
        }),
      },
      {
        id: 'how-address',
        text: 'Jak dodać albo zmienić adres?',
        answer: async () => ({
          text: 'Na stronie „Adresy” możesz dodać adres, edytować go i ustawić jako domyślny. Adres, z którym pracujesz, wybierasz w nagłówku.',
          links: [{ label: 'Adresy', to: '/addresses' }],
        }),
      },
    ],
  },
];
