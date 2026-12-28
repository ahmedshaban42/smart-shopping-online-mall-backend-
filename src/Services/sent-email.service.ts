import { env } from '../config/env';

export type Mail = {
    to: string;
    subject: string;
    text: string;
};

/**
 * There is no real email provider yet, so in development the message is printed
 * instead of sent. Replace this with the Gmail API before production.
 */
export async function sendMail(mail: Mail): Promise<void> {
    if (env.NODE_ENV === 'production') {
        throw new Error('No email provider configured yet');
    }

    console.info(`[dev] mail to ${mail.to}: ${mail.text}`);
}