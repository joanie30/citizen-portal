// lib/i18n.ts - dictionaries + country/browser language detection
export const LANGS = { en: 'English', pt: 'Português', es: 'Español', ru: 'Русский' } as const;
export type Lang = keyof typeof LANGS;
export const LOCALES: Record<Lang, string> = { en: 'en-US', pt: 'pt-PT', es: 'es-ES', ru: 'ru-RU' };
export const isLang = (v: unknown): v is Lang => typeof v === 'string' && v in LANGS;

const COUNTRIES: Record<Lang, string[]> = {
  en: [],
  pt: ['PT', 'BR', 'AO', 'MZ', 'CV', 'GW', 'ST', 'TL'],
  es: ['ES', 'MX', 'AR', 'CO', 'CL', 'PE', 'VE', 'EC', 'GT', 'CU', 'BO', 'DO', 'HN', 'PY', 'SV', 'NI', 'CR', 'PA', 'UY', 'PR', 'GQ'],
  ru: ['RU', 'BY', 'KZ', 'KG'],
};
export function langFromCountry(cc: string): Lang | undefined {
  return (Object.keys(COUNTRIES) as Lang[]).find((l) => COUNTRIES[l].includes(cc.toUpperCase()));
}
export function langFromAcceptLanguage(h?: string | null): Lang | undefined {
  for (const part of (h ?? '').split(',')) {
    const tag = part.split(';')[0].trim().slice(0, 2).toLowerCase();
    if (isLang(tag)) return tag;
  }
}

type Dict = Record<string, string>;

const en: Dict = {
  brand: 'Citizen Status', admin: 'Admin', title: 'One ID. Full picture.',
  subtitle: 'Look up a fictional profile by ID to explore status, family, origin, assets and records.',
  placeholder: 'Enter Profile ID, e.g. US-12345-A', search: 'Search', searching: 'Searching…', try: 'Try', recent: 'Recent',
  demo: 'Fictional demo.', terms: 'View Terms & Conditions',
  eFormat: 'Invalid ID format. Expected something like US-12345-A.', eNotFound: 'Profile not found.', eConnect: 'Failed to connect to the server.',
  attention: 'Attention needed', aId: 'State ID is {s} (exp. {d})', aVeh: '{n} vehicle registration(s) need attention',
  aConv: 'Active conviction on record', idBadge: 'ID {s}', bornUSA: 'Born in the USA', moved: 'Moved to the USA',
  sLiquid: 'Liquid balance', sProperty: 'Property value', sLiab: 'Liabilities', sNet: 'Net position',
  cIdentity: 'Identity', cOrigin: 'Origin', children: 'Children', cFinance: 'Financial & property', vehicles: 'Vehicles', firearms: 'Firearms', legal: 'Legal record',
  dob: 'Date of birth', address: 'Address', marital: 'Marital status', idExp: 'ID expires', placeBirth: 'Place of birth', status: 'Status',
  arrived: 'Arrived', reason: 'Reason', credit: 'Credit score', realEstate: 'Real estate owned', residence: 'Primary residence',
  yrs: '{n} yrs ago', age: 'Age {n}', bornAbbr: 'b.', noChildren: 'No children on record', noneReg: 'None registered', noRecords: 'No records found',
  reveal: 'Reveal', hide: 'Hide',
  aTitle: 'Admin dashboard', aAccess: 'Admin access', aEnter: 'Enter the admin passcode to continue.', passcode: 'Passcode', signIn: 'Sign in', signOut: 'Sign out',
  portal: '← Portal', back: '← Back to portal', uploadNew: 'Upload new profile', editing: 'Editing', cancelEdit: 'Cancel edit', save: 'Save changes',
  uploadBtn: 'Upload profile', profiles: 'Profiles', edit: 'Edit', del: 'Delete', confirmDel: 'Delete profile {id}? This cannot be undone.',
  created: 'Created', updated: 'Updated', deleted: 'Deleted', eWrong: 'Wrong passcode.', eLocked: 'Too many attempts. Try again in 10 minutes.',
  eLoad: 'Could not load profile', eSave: 'Save failed',
  fullName: 'Full name', spouse: 'Spouse name', idStatus: 'ID status', immigration: 'Immigration status', convictions: 'Convictions',
  name: 'Name', make: 'Make', model: 'Model', year: 'Year', plate: 'Plate', registration: 'Registration', type: 'Type', caliber: 'Caliber',
  regId: 'Registration ID', offense: 'Offense', date: 'Date', severity: 'Severity', add: '+ Add', remove: 'Remove',
  pUpload: 'Upload photo', pRemove: 'Remove', pNone: 'No photo', pType: 'Please choose an image file.', pSize: 'Image must be under 5 MB.', pRead: 'Could not read that image.',
  noProfiles: "No profiles yet. Upload the first one.",
  cTax: "Tax profile", tAssessed: "Total tax", tPaid: "Paid", tRemain: "Remaining", tDeadline: "Deadline", tClear: "No tax is outstanding. Thank you.", tPaidFull: "Paid in full", tSoon: "Due in {n} days", tOver: "Overdue by {n} days", tWarnTitle: "Payment required", tWarnDue: "Pay the remaining {a} by {d}. Unpaid tax leads to penalties and interest, and continued non-payment can result in a lien on your property and, ultimately, seizure of your assets. Pay in full before the deadline, or contact the tax office now to arrange a payment plan.", tWarnOver: "Your payment is {n} days overdue and penalties and interest are accruing. Pay {a} immediately. Continued non-payment can result in a lien on your property and the seizure of your assets. Contact the tax office now to arrange payment.",
};

const pt: Dict = {
  brand: 'Estado do Cidadão', admin: 'Admin', title: 'Um ID. Visão completa.',
  subtitle: 'Procure um perfil fictício pelo ID para ver estado, família, origem, bens e registos.',
  placeholder: 'Introduza o ID do perfil, ex. US-12345-A', search: 'Pesquisar', searching: 'A pesquisar…', try: 'Experimente', recent: 'Recentes',
  demo: 'Demonstração fictícia.', terms: 'Ver Termos e Condições',
  eFormat: 'Formato de ID inválido. Esperado algo como US-12345-A.', eNotFound: 'Perfil não encontrado.', eConnect: 'Falha ao ligar ao servidor.',
  attention: 'Requer atenção', aId: 'O ID estadual está {s} (val. {d})', aVeh: '{n} registo(s) de veículo requer(em) atenção',
  aConv: 'Condenação ativa registada', idBadge: 'ID {s}', bornUSA: 'Nascido nos EUA', moved: 'Mudou-se para os EUA',
  sLiquid: 'Saldo líquido', sProperty: 'Valor dos imóveis', sLiab: 'Passivos', sNet: 'Posição líquida',
  cIdentity: 'Identidade', cOrigin: 'Origem', children: 'Filhos', cFinance: 'Finanças e imóveis', vehicles: 'Veículos', firearms: 'Armas de fogo', legal: 'Registo legal',
  dob: 'Data de nascimento', address: 'Morada', marital: 'Estado civil', idExp: 'ID expira', placeBirth: 'Local de nascimento', status: 'Estado',
  arrived: 'Chegada', reason: 'Motivo', credit: 'Pontuação de crédito', realEstate: 'Imóveis', residence: 'Residência principal',
  yrs: 'há {n} anos', age: '{n} anos', bornAbbr: 'nasc.', noChildren: 'Sem filhos registados', noneReg: 'Nenhum registado', noRecords: 'Nenhum registo encontrado',
  reveal: 'Mostrar', hide: 'Ocultar',
  aTitle: 'Painel de administração', aAccess: 'Acesso de administrador', aEnter: 'Introduza o código de administrador para continuar.', passcode: 'Código', signIn: 'Entrar', signOut: 'Terminar sessão',
  portal: '← Portal', back: '← Voltar ao portal', uploadNew: 'Carregar novo perfil', editing: 'A editar', cancelEdit: 'Cancelar edição', save: 'Guardar alterações',
  uploadBtn: 'Carregar perfil', profiles: 'Perfis', edit: 'Editar', del: 'Eliminar', confirmDel: 'Eliminar o perfil {id}? Esta ação não pode ser desfeita.',
  created: 'Criado', updated: 'Atualizado', deleted: 'Eliminado', eWrong: 'Código incorreto.', eLocked: 'Demasiadas tentativas. Tente novamente dentro de 10 minutos.',
  eLoad: 'Não foi possível carregar o perfil', eSave: 'Falha ao guardar',
  fullName: 'Nome completo', spouse: 'Nome do cônjuge', idStatus: 'Estado do ID', immigration: 'Estatuto de imigração', convictions: 'Condenações',
  name: 'Nome', make: 'Marca', model: 'Modelo', year: 'Ano', plate: 'Matrícula', registration: 'Registo', type: 'Tipo', caliber: 'Calibre',
  regId: 'ID de registo', offense: 'Infração', date: 'Data', severity: 'Gravidade', add: '+ Adicionar', remove: 'Remover',
  pUpload: 'Carregar foto', pRemove: 'Remover', pNone: 'Sem foto', pType: 'Escolha um ficheiro de imagem.', pSize: 'A imagem deve ter menos de 5 MB.', pRead: 'Não foi possível ler a imagem.',
  noProfiles: "Ainda não há perfis. Carregue o primeiro.",
  cTax: "Perfil fiscal", tAssessed: "Imposto total", tPaid: "Pago", tRemain: "Em falta", tDeadline: "Prazo", tClear: "Não existe imposto em dívida. Obrigado.", tPaidFull: "Pago na totalidade", tSoon: "Vence em {n} dias", tOver: "Em atraso há {n} dias", tWarnTitle: "Pagamento necessário", tWarnDue: "Pague o valor em falta de {a} até {d}. O imposto não pago gera coimas e juros, e a falta de pagamento continuada pode resultar em penhora dos seus imóveis e, por fim, na apreensão dos seus bens. Pague na totalidade antes do prazo ou contacte já a administração fiscal para acordar um plano de pagamento.", tWarnOver: "O seu pagamento está em atraso há {n} dias e estão a acumular coimas e juros. Pague {a} de imediato. A falta de pagamento continuada pode resultar em penhora dos seus imóveis e na apreensão dos seus bens. Contacte já a administração fiscal para regularizar.",
  Active: 'Ativo', Expired: 'Expirado', 'Pending Renewal': 'Renovação pendente', Valid: 'Válido', Suspended: 'Suspenso', Citizen: 'Cidadão',
  'Permanent Resident': 'Residente permanente', 'Visa Holder': 'Titular de visto', None: 'Nenhum', Infraction: 'Contraordenação', Misdemeanor: 'Delito menor',
  Felony: 'Crime grave', Served: 'Cumprida', Expunged: 'Apagada', Single: 'Solteiro(a)', Married: 'Casado(a)', Divorced: 'Divorciado(a)', Widowed: 'Viúvo(a)',
  Work: 'Trabalho', Family: 'Família', Study: 'Estudos', Asylum: 'Asilo', Other: 'Outro', Handgun: 'Pistola', Rifle: 'Espingarda', Shotgun: 'Caçadeira',
};

const es: Dict = {
  brand: 'Estado del Ciudadano', admin: 'Admin', title: 'Un ID. Panorama completo.',
  subtitle: 'Busca un perfil ficticio por ID para ver estado, familia, origen, bienes y registros.',
  placeholder: 'Introduce el ID del perfil, p. ej. US-12345-A', search: 'Buscar', searching: 'Buscando…', try: 'Prueba', recent: 'Recientes',
  demo: 'Demostración ficticia.', terms: 'Ver Términos y Condiciones',
  eFormat: 'Formato de ID no válido. Se espera algo como US-12345-A.', eNotFound: 'Perfil no encontrado.', eConnect: 'No se pudo conectar con el servidor.',
  attention: 'Requiere atención', aId: 'El ID estatal está {s} (venc. {d})', aVeh: '{n} registro(s) de vehículo requieren atención',
  aConv: 'Condena activa registrada', idBadge: 'ID {s}', bornUSA: 'Nacido en EE. UU.', moved: 'Se mudó a EE. UU.',
  sLiquid: 'Saldo líquido', sProperty: 'Valor de propiedades', sLiab: 'Pasivos', sNet: 'Posición neta',
  cIdentity: 'Identidad', cOrigin: 'Origen', children: 'Hijos', cFinance: 'Finanzas y propiedades', vehicles: 'Vehículos', firearms: 'Armas de fuego', legal: 'Registro legal',
  dob: 'Fecha de nacimiento', address: 'Dirección', marital: 'Estado civil', idExp: 'ID vence', placeBirth: 'Lugar de nacimiento', status: 'Estado',
  arrived: 'Llegada', reason: 'Motivo', credit: 'Puntaje crediticio', realEstate: 'Inmuebles', residence: 'Residencia principal',
  yrs: 'hace {n} años', age: '{n} años', bornAbbr: 'nac.', noChildren: 'Sin hijos registrados', noneReg: 'Ninguno registrado', noRecords: 'No se encontraron registros',
  reveal: 'Mostrar', hide: 'Ocultar',
  aTitle: 'Panel de administración', aAccess: 'Acceso de administrador', aEnter: 'Introduce el código de administrador para continuar.', passcode: 'Código', signIn: 'Entrar', signOut: 'Cerrar sesión',
  portal: '← Portal', back: '← Volver al portal', uploadNew: 'Subir nuevo perfil', editing: 'Editando', cancelEdit: 'Cancelar edición', save: 'Guardar cambios',
  uploadBtn: 'Subir perfil', profiles: 'Perfiles', edit: 'Editar', del: 'Eliminar', confirmDel: '¿Eliminar el perfil {id}? Esta acción no se puede deshacer.',
  created: 'Creado', updated: 'Actualizado', deleted: 'Eliminado', eWrong: 'Código incorrecto.', eLocked: 'Demasiados intentos. Inténtalo de nuevo en 10 minutos.',
  eLoad: 'No se pudo cargar el perfil', eSave: 'Error al guardar',
  fullName: 'Nombre completo', spouse: 'Nombre del cónyuge', idStatus: 'Estado del ID', immigration: 'Estatus migratorio', convictions: 'Condenas',
  name: 'Nombre', make: 'Marca', model: 'Modelo', year: 'Año', plate: 'Matrícula', registration: 'Registro', type: 'Tipo', caliber: 'Calibre',
  regId: 'ID de registro', offense: 'Delito', date: 'Fecha', severity: 'Gravedad', add: '+ Añadir', remove: 'Quitar',
  pUpload: 'Subir foto', pRemove: 'Quitar', pNone: 'Sin foto', pType: 'Elige un archivo de imagen.', pSize: 'La imagen debe pesar menos de 5 MB.', pRead: 'No se pudo leer la imagen.',
  noProfiles: "Aún no hay perfiles. Sube el primero.",
  cTax: "Perfil fiscal", tAssessed: "Impuesto total", tPaid: "Pagado", tRemain: "Pendiente", tDeadline: "Fecha límite", tClear: "No hay impuestos pendientes. Gracias.", tPaidFull: "Pagado en su totalidad", tSoon: "Vence en {n} días", tOver: "Vencido hace {n} días", tWarnTitle: "Pago requerido", tWarnDue: "Pague los {a} pendientes antes del {d}. El impuesto impago genera multas e intereses, y el impago continuado puede dar lugar a un embargo sobre sus propiedades y, finalmente, a la incautación de sus bienes. Pague el total antes de la fecha límite o contacte ahora con la administración tributaria para acordar un plan de pagos.", tWarnOver: "Su pago lleva {n} días de retraso y se están acumulando multas e intereses. Pague {a} de inmediato. El impago continuado puede dar lugar a un embargo sobre sus propiedades y a la incautación de sus bienes. Contacte ahora con la administración tributaria para regularizar.",
  Active: 'Activo', Expired: 'Vencido', 'Pending Renewal': 'Renovación pendiente', Valid: 'Válido', Suspended: 'Suspendido', Citizen: 'Ciudadano',
  'Permanent Resident': 'Residente permanente', 'Visa Holder': 'Titular de visa', None: 'Ninguno', Infraction: 'Infracción', Misdemeanor: 'Delito menor',
  Felony: 'Delito grave', Served: 'Cumplida', Expunged: 'Borrada', Single: 'Soltero/a', Married: 'Casado/a', Divorced: 'Divorciado/a', Widowed: 'Viudo/a',
  Work: 'Trabajo', Family: 'Familia', Study: 'Estudios', Asylum: 'Asilo', Other: 'Otro', Handgun: 'Pistola', Rifle: 'Rifle', Shotgun: 'Escopeta',
};

const ru: Dict = {
  brand: 'Статус гражданина', admin: 'Админ', title: 'Один ID. Полная картина.',
  subtitle: 'Найдите вымышленный профиль по ID: статус, семья, происхождение, имущество и записи.',
  placeholder: 'Введите ID профиля, например US-12345-A', search: 'Поиск', searching: 'Поиск…', try: 'Примеры', recent: 'Недавние',
  demo: 'Вымышленная демонстрация.', terms: 'Условия использования',
  eFormat: 'Неверный формат ID. Ожидается что-то вроде US-12345-A.', eNotFound: 'Профиль не найден.', eConnect: 'Не удалось подключиться к серверу.',
  attention: 'Требует внимания', aId: 'Государственный ID: {s} (срок: {d})', aVeh: 'Регистраций ТС, требующих внимания: {n}',
  aConv: 'Есть действующая судимость', idBadge: 'ID: {s}', bornUSA: 'Родился в США', moved: 'Переехал в США',
  sLiquid: 'Ликвидный баланс', sProperty: 'Стоимость недвижимости', sLiab: 'Обязательства', sNet: 'Чистая позиция',
  cIdentity: 'Личные данные', cOrigin: 'Происхождение', children: 'Дети', cFinance: 'Финансы и имущество', vehicles: 'Транспорт', firearms: 'Огнестрельное оружие', legal: 'Правовые записи',
  dob: 'Дата рождения', address: 'Адрес', marital: 'Семейное положение', idExp: 'ID действителен до', placeBirth: 'Место рождения', status: 'Статус',
  arrived: 'Прибытие', reason: 'Причина', credit: 'Кредитный рейтинг', realEstate: 'Недвижимость', residence: 'Основное жильё',
  yrs: '{n} л. назад', age: '{n} лет', bornAbbr: 'род.', noChildren: 'Детей в записях нет', noneReg: 'Не зарегистрировано', noRecords: 'Записей не найдено',
  reveal: 'Показать', hide: 'Скрыть',
  aTitle: 'Панель администратора', aAccess: 'Доступ администратора', aEnter: 'Введите код администратора, чтобы продолжить.', passcode: 'Код', signIn: 'Войти', signOut: 'Выйти',
  portal: '← Портал', back: '← Назад на портал', uploadNew: 'Загрузить новый профиль', editing: 'Редактирование', cancelEdit: 'Отменить', save: 'Сохранить изменения',
  uploadBtn: 'Загрузить профиль', profiles: 'Профили', edit: 'Изменить', del: 'Удалить', confirmDel: 'Удалить профиль {id}? Это действие нельзя отменить.',
  created: 'Создан', updated: 'Обновлён', deleted: 'Удалён', eWrong: 'Неверный код.', eLocked: 'Слишком много попыток. Повторите через 10 минут.',
  eLoad: 'Не удалось загрузить профиль', eSave: 'Не удалось сохранить',
  fullName: 'Полное имя', spouse: 'Имя супруга(и)', idStatus: 'Статус ID', immigration: 'Иммиграционный статус', convictions: 'Судимости',
  name: 'Имя', make: 'Марка', model: 'Модель', year: 'Год', plate: 'Номер', registration: 'Регистрация', type: 'Тип', caliber: 'Калибр',
  regId: 'Регистрационный ID', offense: 'Правонарушение', date: 'Дата', severity: 'Тяжесть', add: '+ Добавить', remove: 'Удалить',
  pUpload: 'Загрузить фото', pRemove: 'Удалить', pNone: 'Нет фото', pType: 'Выберите файл изображения.', pSize: 'Размер изображения не более 5 МБ.', pRead: 'Не удалось прочитать изображение.',
  noProfiles: "Профилей пока нет. Загрузите первый.",
  cTax: "Налоговый профиль", tAssessed: "Всего налога", tPaid: "Оплачено", tRemain: "Осталось", tDeadline: "Срок оплаты", tClear: "Задолженности по налогам нет. Спасибо.", tPaidFull: "Оплачено полностью", tSoon: "Срок через {n} дн.", tOver: "Просрочено на {n} дн.", tWarnTitle: "Требуется оплата", tWarnDue: "Оплатите оставшиеся {a} до {d}. Неуплаченный налог влечёт штрафы и пени, а продолжающаяся неуплата может привести к аресту вашего имущества и, в конечном счёте, к его изъятию. Оплатите полностью до окончания срока или немедленно обратитесь в налоговую службу, чтобы договориться о рассрочке.", tWarnOver: "Ваш платёж просрочен на {n} дн., начисляются штрафы и пени. Немедленно оплатите {a}. Продолжающаяся неуплата может привести к аресту вашего имущества и его изъятию. Незамедлительно обратитесь в налоговую службу для урегулирования.",
  Active: 'Активен', Expired: 'Просрочен', 'Pending Renewal': 'Ожидает продления', Valid: 'Действителен', Suspended: 'Приостановлен', Citizen: 'Гражданин',
  'Permanent Resident': 'Постоянный резидент', 'Visa Holder': 'Владелец визы', None: 'Нет', Infraction: 'Нарушение', Misdemeanor: 'Проступок',
  Felony: 'Тяжкое преступление', Served: 'Отбыто', Expunged: 'Погашено', Single: 'Не женат/не замужем', Married: 'В браке', Divorced: 'В разводе', Widowed: 'Вдовец/вдова',
  Work: 'Работа', Family: 'Семья', Study: 'Учёба', Asylum: 'Убежище', Other: 'Другое', Handgun: 'Пистолет', Rifle: 'Винтовка', Shotgun: 'Дробовик',
};

export const dict: Record<Lang, Dict> = { en, pt, es, ru };
