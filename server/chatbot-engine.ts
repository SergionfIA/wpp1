import { IStorage } from "./storage";

interface ChatbotSession {
  flowId: number;
  currentStep: string;
  data: Record<string, any>;
  lastActivity: number;
}

const sessions = new Map<string, ChatbotSession>();

const SESSION_TIMEOUT = 30 * 60 * 1000;

function getSessionKey(companyId: number, contactPhone: string) {
  return `${companyId}:${contactPhone}`;
}

function cleanExpiredSessions() {
  const now = Date.now();
  const keys = Array.from(sessions.keys());
  for (const key of keys) {
    const session = sessions.get(key);
    if (session && now - session.lastActivity > SESSION_TIMEOUT) {
      sessions.delete(key);
    }
  }
}

setInterval(cleanExpiredSessions, 5 * 60 * 1000);

export async function processChatbotMessage(
  storage: IStorage,
  companyId: number,
  contactPhone: string,
  messageText: string,
  conversationId: number,
  sendReply: (text: string) => Promise<void>,
): Promise<boolean> {
  const sessionKey = getSessionKey(companyId, contactPhone);
  const existingSession = sessions.get(sessionKey);

  if (existingSession) {
    return await processSessionStep(
      storage,
      sessionKey,
      existingSession,
      messageText,
      companyId,
      conversationId,
      sendReply,
    );
  }

  const normalizedText = messageText.toLowerCase().trim();
  const flows = await storage.getChatbotFlows(companyId);
  const activeFlows = flows.filter((f) => f.active && f.triggerKeyword);

  for (const flow of activeFlows) {
    const keywords = (flow.triggerKeyword || "")
      .toLowerCase()
      .split(",")
      .map((k) => k.trim());
    if (keywords.some((kw) => normalizedText.includes(kw))) {
      return await startFlow(
        storage,
        sessionKey,
        flow,
        companyId,
        contactPhone,
        conversationId,
        sendReply,
      );
    }
  }

  return false;
}

async function startFlow(
  storage: IStorage,
  sessionKey: string,
  flow: any,
  companyId: number,
  contactPhone: string,
  conversationId: number,
  sendReply: (text: string) => Promise<void>,
): Promise<boolean> {
  const nodes = flow.nodes || [];

  const isSchedulingFlow = nodes.some(
    (n: any) => n.type === "agendamento" || n.type === "scheduling",
  );

  if (isSchedulingFlow) {
    return await startSchedulingFlow(
      storage,
      sessionKey,
      flow,
      companyId,
      contactPhone,
      conversationId,
      sendReply,
    );
  }

  for (const node of nodes) {
    if (node.type === "message" && node.content) {
      await sendReply(node.content);
      await saveReplyMessage(storage, conversationId, node.content);
    }
  }
  return true;
}

async function startSchedulingFlow(
  storage: IStorage,
  sessionKey: string,
  flow: any,
  companyId: number,
  contactPhone: string,
  conversationId: number,
  sendReply: (text: string) => Promise<void>,
): Promise<boolean> {
  const clinics = await storage.getClinics(companyId);
  const activeClinics = clinics.filter((c) => c.active);

  if (activeClinics.length === 0) {
    await sendReply("Desculpe, nao temos clinicas disponiveis no momento.");
    await saveReplyMessage(
      storage,
      conversationId,
      "Desculpe, nao temos clinicas disponiveis no momento.",
    );
    return true;
  }

  let msg =
    "Olá! Vou te ajudar a agendar uma consulta.\n\nEscolha a clinica:\n";
  activeClinics.forEach((clinic, i) => {
    msg += `\n${i + 1}. ${clinic.name}`;
    if (clinic.address) msg += ` - ${clinic.address}`;
  });
  msg += "\n\nDigite o numero da clinica desejada:";

  sessions.set(sessionKey, {
    flowId: flow.id,
    currentStep: "choose_clinic",
    data: { clinics: activeClinics.map((c) => ({ id: c.id, name: c.name })) },
    lastActivity: Date.now(),
  });

  await sendReply(msg);
  await saveReplyMessage(storage, conversationId, msg);
  return true;
}

async function processSessionStep(
  storage: IStorage,
  sessionKey: string,
  session: ChatbotSession,
  messageText: string,
  companyId: number,
  conversationId: number,
  sendReply: (text: string) => Promise<void>,
): Promise<boolean> {
  const text = messageText.trim();
  session.lastActivity = Date.now();

  if (text.toLowerCase() === "cancelar" || text.toLowerCase() === "sair") {
    sessions.delete(sessionKey);
    await sendReply(
      "Agendamento cancelado. Se precisar de algo mais, e so falar!",
    );
    await saveReplyMessage(
      storage,
      conversationId,
      "Agendamento cancelado. Se precisar de algo mais, e so falar!",
    );
    return true;
  }

  switch (session.currentStep) {
    case "choose_clinic":
      return await handleChooseClinic(
        storage,
        sessionKey,
        session,
        text,
        companyId,
        conversationId,
        sendReply,
      );
    case "choose_date":
      return await handleChooseDate(
        storage,
        sessionKey,
        session,
        text,
        companyId,
        conversationId,
        sendReply,
      );
    case "choose_slot":
      return await handleChooseSlot(
        storage,
        sessionKey,
        session,
        text,
        companyId,
        conversationId,
        sendReply,
      );
    case "collect_name":
      return await handleCollectName(
        storage,
        sessionKey,
        session,
        text,
        companyId,
        conversationId,
        sendReply,
      );
    case "collect_company":
      return await handleCollectCompany(
        storage,
        sessionKey,
        session,
        text,
        companyId,
        conversationId,
        sendReply,
      );
    case "confirm":
      return await handleConfirm(
        storage,
        sessionKey,
        session,
        text,
        companyId,
        conversationId,
        sendReply,
      );
    default:
      sessions.delete(sessionKey);
      return false;
  }
}

async function handleChooseClinic(
  storage: IStorage,
  sessionKey: string,
  session: ChatbotSession,
  text: string,
  companyId: number,
  conversationId: number,
  sendReply: (text: string) => Promise<void>,
): Promise<boolean> {
  const num = parseInt(text);
  const clinicsList = session.data.clinics || [];

  if (isNaN(num) || num < 1 || num > clinicsList.length) {
    await sendReply(
      `Por favor, digite um numero de 1 a ${clinicsList.length}.`,
    );
    await saveReplyMessage(
      storage,
      conversationId,
      `Por favor, digite um numero de 1 a ${clinicsList.length}.`,
    );
    return true;
  }

  const chosen = clinicsList[num - 1];
  session.data.clinicId = chosen.id;
  session.data.clinicName = chosen.name;
  session.currentStep = "choose_date";

  const today = new Date();
  const dates: string[] = [];
  const dayNames = [
    "Domingo",
    "Segunda",
    "Terca",
    "Quarta",
    "Quinta",
    "Sexta",
    "Sabado",
  ];

  for (let i = 0; i < 7; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    const dayOfWeek = d.getDay();
    if (dayOfWeek >= 1 && dayOfWeek <= 5) {
      const dateStr = d.toISOString().split("T")[0];
      const dayParts = dateStr.split("-");
      dates.push(`${dayParts[2]}/${dayParts[1]} (${dayNames[dayOfWeek]})`);
      if (!session.data.dateOptions) session.data.dateOptions = [];
      session.data.dateOptions.push(dateStr);
    }
    if (session.data.dateOptions && session.data.dateOptions.length >= 5) break;
  }

  let msg = `Clinica: *${chosen.name}*\n\nEscolha a data:\n`;
  session.data.dateOptions.forEach((d: string, i: number) => {
    msg += `\n${i + 1}. ${dates[i]}`;
  });
  msg += "\n\nDigite o numero da data desejada:";

  await sendReply(msg);
  await saveReplyMessage(storage, conversationId, msg);
  return true;
}

async function handleChooseDate(
  storage: IStorage,
  sessionKey: string,
  session: ChatbotSession,
  text: string,
  companyId: number,
  conversationId: number,
  sendReply: (text: string) => Promise<void>,
): Promise<boolean> {
  const num = parseInt(text);
  const dateOptions = session.data.dateOptions || [];

  if (isNaN(num) || num < 1 || num > dateOptions.length) {
    await sendReply(
      `Por favor, digite um numero de 1 a ${dateOptions.length}.`,
    );
    await saveReplyMessage(
      storage,
      conversationId,
      `Por favor, digite um numero de 1 a ${dateOptions.length}.`,
    );
    return true;
  }

  const chosenDate = dateOptions[num - 1];
  session.data.date = chosenDate;

  const clinic = await storage.getClinic(session.data.clinicId);
  if (!clinic) {
    await sendReply("Clinica nao encontrada. Tente novamente.");
    await saveReplyMessage(
      storage,
      conversationId,
      "Clinica nao encontrada. Tente novamente.",
    );
    sessions.delete(sessionKey);
    return true;
  }

  const link = await storage.getCalendarLinkByClinic(session.data.clinicId);
  if (!link) {
    await sendReply(
      "Esta clinica nao possui um calendario vinculado. Entre em contato com nosso atendimento.",
    );
    await saveReplyMessage(
      storage,
      conversationId,
      "Esta clinica nao possui um calendario vinculado. Entre em contato com nosso atendimento.",
    );
    sessions.delete(sessionKey);
    return true;
  }

  try {
    const { getAvailableSlots } = await import("./google-calendar");
    const slots = await getAvailableSlots(
      link.calendarId,
      chosenDate,
      clinic.startTime,
      clinic.endTime,
      clinic.breakStartTime,
      clinic.breakEndTime,
      clinic.slotDurationMinutes || 30,
    );

    if (slots.length === 0) {
      await sendReply(
        `Nao ha horarios disponiveis para ${formatDate(chosenDate)}. Deseja escolher outra data? Digite "cancelar" para sair ou outra data (1-${dateOptions.length}).`,
      );
      await saveReplyMessage(
        storage,
        conversationId,
        `Nao ha horarios disponiveis para ${formatDate(chosenDate)}.`,
      );
      session.currentStep = "choose_date";
      return true;
    }

    session.data.slots = slots;
    session.currentStep = "choose_slot";

    let msg = `Horarios disponiveis para ${formatDate(chosenDate)} na *${session.data.clinicName}*:\n`;
    slots.forEach((slot, i) => {
      msg += `\n${i + 1}. ${slot.display}`;
    });
    msg += "\n\nDigite o numero do horario desejado:";

    await sendReply(msg);
    await saveReplyMessage(storage, conversationId, msg);
  } catch (err: any) {
    await sendReply(
      "Erro ao verificar disponibilidade. Tente novamente mais tarde.",
    );
    await saveReplyMessage(
      storage,
      conversationId,
      "Erro ao verificar disponibilidade.",
    );
    sessions.delete(sessionKey);
  }

  return true;
}

async function handleChooseSlot(
  storage: IStorage,
  sessionKey: string,
  session: ChatbotSession,
  text: string,
  companyId: number,
  conversationId: number,
  sendReply: (text: string) => Promise<void>,
): Promise<boolean> {
  const num = parseInt(text);
  const slots = session.data.slots || [];

  if (isNaN(num) || num < 1 || num > slots.length) {
    await sendReply(`Por favor, digite um numero de 1 a ${slots.length}.`);
    await saveReplyMessage(
      storage,
      conversationId,
      `Por favor, digite um numero de 1 a ${slots.length}.`,
    );
    return true;
  }

  const chosen = slots[num - 1];
  session.data.startTime = chosen.start;
  session.data.endTime = chosen.end;
  session.data.slotDisplay = chosen.display;
  session.currentStep = "collect_name";

  await sendReply("Por favor, digite seu *nome completo*:");
  await saveReplyMessage(
    storage,
    conversationId,
    "Por favor, digite seu nome completo:",
  );
  return true;
}

async function handleCollectName(
  storage: IStorage,
  sessionKey: string,
  session: ChatbotSession,
  text: string,
  companyId: number,
  conversationId: number,
  sendReply: (text: string) => Promise<void>,
): Promise<boolean> {
  if (text.length < 2) {
    await sendReply("Por favor, informe seu nome completo.");
    await saveReplyMessage(
      storage,
      conversationId,
      "Por favor, informe seu nome completo.",
    );
    return true;
  }

  session.data.contactName = text;
  session.currentStep = "collect_company";

  await sendReply(
    "Agora, informe o nome da sua *empresa* (ou digite 'Particular' se for pessoa fisica):",
  );
  await saveReplyMessage(
    storage,
    conversationId,
    "Informe o nome da sua empresa:",
  );
  return true;
}

async function handleCollectCompany(
  storage: IStorage,
  sessionKey: string,
  session: ChatbotSession,
  text: string,
  companyId: number,
  conversationId: number,
  sendReply: (text: string) => Promise<void>,
): Promise<boolean> {
  session.data.contactCompany = text;
  session.currentStep = "confirm";

  const msg =
    `Confira os dados do agendamento:\n\n` +
    `Clinica: *${session.data.clinicName}*\n` +
    `Data: *${formatDate(session.data.date)}*\n` +
    `Horario: *${session.data.slotDisplay}*\n` +
    `Nome: *${session.data.contactName}*\n` +
    `Empresa: *${session.data.contactCompany}*\n\n` +
    `Confirma? Digite *1* para Sim ou *2* para Nao.`;

  await sendReply(msg);
  await saveReplyMessage(storage, conversationId, msg);
  return true;
}

async function handleConfirm(
  storage: IStorage,
  sessionKey: string,
  session: ChatbotSession,
  text: string,
  companyId: number,
  conversationId: number,
  sendReply: (text: string) => Promise<void>,
): Promise<boolean> {
  if (
    text === "2" ||
    text.toLowerCase() === "nao" ||
    text.toLowerCase() === "não"
  ) {
    sessions.delete(sessionKey);
    await sendReply(
      "Agendamento cancelado. Se precisar de algo mais, e so falar!",
    );
    await saveReplyMessage(storage, conversationId, "Agendamento cancelado.");
    return true;
  }

  if (text !== "1" && text.toLowerCase() !== "sim") {
    await sendReply(
      "Por favor, digite *1* para confirmar ou *2* para cancelar.",
    );
    await saveReplyMessage(
      storage,
      conversationId,
      "Digite 1 para confirmar ou 2 para cancelar.",
    );
    return true;
  }

  try {
    const link = await storage.getCalendarLinkByClinic(session.data.clinicId);
    if (!link) {
      throw new Error("Calendario nao vinculado");
    }

    const { createCalendarEvent } = await import("./google-calendar");
    const description = `Nome: ${session.data.contactName}\nEmpresa: ${session.data.contactCompany}\nAgendado via WhatsApp Chatbot`;

    const eventResult = await createCalendarEvent(
      link.calendarId,
      `Consulta - ${session.data.contactName} (${session.data.contactCompany})`,
      description,
      session.data.startTime,
      session.data.endTime,
    );

    const contactPhone = sessionKey.split(":")[1];
    let contact = await storage.getContactByPhone(companyId, contactPhone);
    if (!contact) {
      contact = await storage.createContact({
        companyId,
        phone: contactPhone,
        name: session.data.contactName,
      });
    }

    await storage.createAppointment({
      companyId,
      contactId: contact.id,
      startTime: new Date(session.data.startTime),
      endTime: new Date(session.data.endTime),
      title: `Consulta - ${session.data.contactName}`,
      description,
      googleEventId: eventResult.eventId,
      status: "confirmado",
    });

    const successMsg =
      `Agendamento confirmado!\n\n` +
      `Clinica: ${session.data.clinicName}\n` +
      `Data: ${formatDate(session.data.date)}\n` +
      `Horario: ${session.data.slotDisplay}\n` +
      `Nome: ${session.data.contactName}\n\n` +
      `Ate la! Qualquer duvida, estamos a disposicao.`;

    await sendReply(successMsg);
    await saveReplyMessage(storage, conversationId, successMsg);
    sessions.delete(sessionKey);
  } catch (err: any) {
    console.error("Erro ao criar agendamento:", err);
    await sendReply(
      "Ocorreu um erro ao finalizar o agendamento. Por favor, tente novamente ou fale com nosso atendimento.",
    );
    await saveReplyMessage(
      storage,
      conversationId,
      "Erro ao criar agendamento.",
    );
    sessions.delete(sessionKey);
  }

  return true;
}

function formatDate(dateStr: string): string {
  const [year, month, day] = dateStr.split("-");
  return `${day}/${month}/${year}`;
}

async function saveReplyMessage(
  storage: IStorage,
  conversationId: number,
  content: string,
) {
  await storage.createMessage({
    conversationId,
    content,
    type: "texto",
    fromMe: true,
  });
}
