// components/TermsGate.tsx
'use client';

import { useEffect, useState, type ReactNode } from 'react';

export const TERMS_KEY = 'ncsp-terms-v3';

const SECTIONS: [string, string][] = [
  ['Только демонстрация', 'Этот портал — концептуальная демонстрация. Все люди, адреса, фотографии, записи и суммы являются вымышленными или тестовыми данными, введёнными пользователем. Портал не связан ни с одним государственным органом. Единой национальной базы данных такого рода не существует: реальные системы ограничены федеральными законами и законами штатов о конфиденциальности.'],
  ['Допустимое использование', 'Используйте демо только для дизайна, тестирования и обучения. Не вводите номера реальных государственных документов, реальные банковские счета и чужие персональные данные. Не используйте демо для идентификации, профилирования или принятия решений в отношении реальных лиц.'],
  ['Данные и конфиденциальность', 'Профили (включая регистрацию пользователей) хранятся в базе данных Google Firestore, подключённой к демо, либо временно в памяти сервера, если база не подключена. Фотографии уменьшаются в вашем браузере и сохраняются вместе с профилем. Для выбора языка сайт определяет примерную страну по IP-адресу: через заголовки хостинга либо, при локальном запуске, через сервис геолокации ipapi.co. IP-адрес не сохраняется. Больше демо ничего не передаёт третьим лицам.'],
  ['Биометрические данные', 'Регистрация и восстановление доступа используют камеру вашего устройства для проверки живости (моргание и поворот головы) и распознавания лица. Анализ выполняется в вашем браузере; на сервер передаются числовой шаблон лица и фотография профиля, которые хранятся вместе с профилем. Шаблон используется только для подтверждения вашей личности при сбросе кода доступа. Регистрируясь, вы даёте явное согласие на такую обработку; удаление данных возможно через администратора. Демо не заменяет сертифицированную систему биометрической проверки.'],
  ['Отсутствие гарантий', 'Демо предоставляется «как есть», без каких-либо гарантий. Ничто из отображаемого не является юридической, финансовой или иммиграционной консультацией либо официальной записью.'],
  ['Изменения', 'Условия могут изменяться. Ваше согласие хранится в этом браузере, и при обновлении условий вас попросят согласиться снова.'],
];

export default function TermsGate({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [accepted, setAccepted] = useState(false);

  useEffect(() => {
    setAccepted(localStorage.getItem(TERMS_KEY) === 'accepted');
    setReady(true);
  }, []);

  if (!ready) return null;
  if (accepted) return <>{children}</>;

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-2xl rounded-[2rem] bg-gradient-to-br from-violet-500/50 via-white/10 to-cyan-400/50 p-px shadow-2xl shadow-violet-950/40">
        <div className="rounded-[calc(2rem-1px)] bg-[#0b0d1a]/90 p-8 backdrop-blur-2xl md:p-10">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-violet-500 to-cyan-400" />
            <span className="font-semibold tracking-tight text-white">Citizen Status</span>
          </div>

          <div lang="ru">
            <p className="mt-8 text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300">Перед началом работы</p>
            <h1 className="mt-2 bg-gradient-to-b from-white to-slate-400 bg-clip-text text-4xl font-semibold tracking-tight text-transparent">
              Условия использования
            </h1>

            <div className="mt-6 max-h-72 space-y-5 overflow-y-auto pr-3 text-sm leading-relaxed text-slate-300 [scrollbar-color:rgba(255,255,255,0.2)_transparent] [scrollbar-width:thin]">
              {SECTIONS.map(([title, body], i) => (
                <div key={title} className="flex gap-4">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500/30 to-cyan-400/30 text-xs font-semibold text-cyan-200 ring-1 ring-white/10">
                    {i + 1}
                  </span>
                  <div>
                    <h2 className="font-semibold text-white">{title}</h2>
                    <p className="mt-1 text-slate-400">{body}</p>
                  </div>
                </div>
              ))}
            </div>

            <p className="mt-6 text-xs text-slate-500">Нажимая Accept, вы соглашаетесь с этими условиями.</p>
          </div>

          <button
            onClick={() => { localStorage.setItem(TERMS_KEY, 'accepted'); setAccepted(true); }}
            className="mt-4 w-full rounded-2xl bg-gradient-to-r from-violet-500 to-cyan-400 px-6 py-3.5 font-semibold text-slate-950 transition hover:brightness-110"
          >
            Accept
          </button>
        </div>
      </div>
    </div>
  );
}
