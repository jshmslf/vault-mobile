export interface PasswordOptions {
    length: number;
    uppercase: boolean;
    numbers: boolean;
    symbols: boolean;
    noAmbiguous: boolean;
}

export function generatePassword(options: PasswordOptions): string {
    const lower = 'abcdefghijklmnopqrstuvwxyz';
    const upper = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const nums = '0123456789';
    const symbols = '!@#$%^&*()_+~`|}{[]:;?><,./-=';
    const ambiguous = 'il1Lo0O';

    let charset = lower;
    if (options.uppercase) charset += upper;
    if (options.numbers) charset += nums;
    if (options.symbols) charset += symbols;
    if (options.noAmbiguous) {
        charset = charset.split('').filter(c => !ambiguous.includes(c)).join('');
    }

    return Array.from(
        { length: options.length },
        () => charset[Math.floor(Math.random() * charset.length)]
    ).join('');
}