export type Mail={
    to:string,
    subject:string,
    text:string
}

export async function sendMail(mail:Mail):Promise<void> {
    console.log(`\n[mail] to=${mail.to}\n[mail] subject=${mail.subject}\n${mail.text}\n`);
}