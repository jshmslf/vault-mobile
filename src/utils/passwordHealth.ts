export type HealthStatus = 'healthy' | 'aging' | 'overdue' | 'unknown';

export function getPasswordHealth(lastChangedAt: string | null): {
    status: HealthStatus;
    ageInDays: number | null;
    label: string;
    daysUntilDue: number | null;
} {
    if (!lastChangedAt) {
        return { status: 'unknown', ageInDays: null, label: 'Unknown', daysUntilDue: null };
    }

    const ageInDays = Math.floor(
        (Date.now() - new Date(lastChangedAt).getTime()) / (1000 * 60 * 60 * 24)
    );

    const daysUntilDue = 90 - ageInDays;

    if (ageInDays >= 90) {
        return { status: 'overdue', ageInDays, label: 'Overdue', daysUntilDue: 0 }
    }
    if (ageInDays >= 75) {
        return { status: 'aging', ageInDays, label: `Due in ${daysUntilDue} days`, daysUntilDue }
    }
    return { status: 'healthy', ageInDays, label: 'Healthy', daysUntilDue }
}