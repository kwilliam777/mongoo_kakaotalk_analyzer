import { ChatMessage } from './parser';

export interface MemberStats {
    name: string;
    messageCount: number;
    totalLength: number;
    averageLength: number;
    activeHours: { [hour: number]: number }; // 0-23 hour count
    characteristics: string[];
}

export function analyzeChat(messages: ChatMessage[], members: Set<string>): MemberStats[] {
    const statsMap = new Map<string, MemberStats>();

    // Initialize stats for each member
    members.forEach(member => {
        statsMap.set(member, {
            name: member,
            messageCount: 0,
            totalLength: 0,
            averageLength: 0,
            activeHours: {},
            characteristics: []
        });
    });

    // Aggregate Data
    messages.forEach(msg => {
        const stats = statsMap.get(msg.sender);
        if (!stats) return;

        stats.messageCount++;
        stats.totalLength += msg.content.length;

        const hour = msg.date.getHours();
        stats.activeHours[hour] = (stats.activeHours[hour] || 0) + 1;
    });

    // Final Calculations & Characteristics Assignment
    const allStats = Array.from(statsMap.values());
    const sortedByCount = [...allStats].sort((a, b) => b.messageCount - a.messageCount);

    if (sortedByCount.length === 0) return [];

    const maxMessages = sortedByCount[0].messageCount;
    const avgMessages = allStats.reduce((sum, s) => sum + s.messageCount, 0) / allStats.length;

    return allStats.map(stat => {
        // 1. Averages
        stat.averageLength = stat.messageCount > 0 ? Math.round(stat.totalLength / stat.messageCount) : 0;

        // 2. Characteristics Logic
        const traits: string[] = [];

        // "Talkative": Top 20% of message count or significantly above average
        if (stat.messageCount > avgMessages * 1.5) {
            traits.push("Talkative 🦜");
        }

        // "Quiet Observer": Bottom 20%
        if (stat.messageCount < avgMessages * 0.5) {
            traits.push("Ghost 👻");
        }

        // "Night Owl": Most activity between 00:00 - 05:00
        const nightMsgs = [0, 1, 2, 3, 4, 5].reduce((sum, h) => sum + (stat.activeHours[h] || 0), 0);
        const dayMsgs = stat.messageCount - nightMsgs; // Simplified
        if (nightMsgs > stat.messageCount * 0.3) {
            traits.push("Night Owl 🦉");
        }

        // "Early Bird": Most activity between 05:00 - 09:00
        const mornsMsgs = [5, 6, 7, 8, 9].reduce((sum, h) => sum + (stat.activeHours[h] || 0), 0);
        if (mornsMsgs > stat.messageCount * 0.3) {
            traits.push("Early Bird 🌅");
        }

        // "Emoji Lover" (Naive check: if avg length is very short but count is high, or regex check later)
        // For now, let's use "Short & Sweet"
        if (stat.averageLength < 5 && stat.messageCount > 10) {
            traits.push("Short Responder ⚡");
        }

        // "Essayist": Long Average Length
        if (stat.averageLength > 50) {
            traits.push("Novelist 📚");
        }

        stat.characteristics = traits;
        return stat;
    });
}
