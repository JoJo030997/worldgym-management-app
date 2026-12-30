export const getWhatsAppLink = (phone, message) => {
  // Clean phone number of any non-digit characters
  const cleanedPhone = phone.replace(/\D/g, '');
  const encodedText = encodeURIComponent(message);
  return `https://wa.me/${cleanedPhone}?text=${encodedText}`;
};

export const getOverdueMessage = (memberName, dateStr, gymName = 'World Gym') => {
  return `Hola ${memberName}, te saludamos de ${gymName}. Te recordamos que tu mensualidad está vencida desde el ${dateStr}. Agradecemos tu apoyo poniéndote al día. ¡Que tengas un excelente día!`;
};

export const getUpcomingMessage = (memberName, dateStr, daysLeft, gymName = 'World Gym') => {
  const daysText = daysLeft === 0 ? 'hoy' : (daysLeft === 1 ? 'mañana' : `en ${daysLeft} días`);
  return `Hola ${memberName}, te saludamos de ${gymName}. Te recordamos que tu membresía vence ${daysText} (${dateStr}). ¡Te esperamos para renovar tu plan y seguir entrenando con todo!`;
};
