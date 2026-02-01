export interface ChatMessage {
    date: Date;
    sender: string;
    content: string;
}

export interface ParseResult {
    messages: ChatMessage[];
    members: Set<string>;
    error?: string;
    unmatchedLines?: string[];
}

export function parseKakaoTalk(text: string): ParseResult {
    const lines = text.split('\n');
    const messages: ChatMessage[] = [];
    const members = new Set<string>();
    const result: { unmatchedLines: string[] } = { unmatchedLines: [] };

    // Regex for Typical Mobile Format: "2023년 10월 25일 오전 10:30, 홍길동 : 안녕하세요"
    // Note: Date part might vary based on system language, but typically it starts with Year.
    // We will try a few patterns.


    // 1. Mobile Format (Korean): 2023. 1. 1. 오전 12:00, Name : Message
    const mobileRegex = /^(\d{4}[.년]\s*\d{1,2}[.월]\s*\d{1,2}[.일]?\s*(?:오전|오후)\s*\d{1,2}:\d{2}),\s*([^:]+)\s*:\s*(.+)$/;

    // 2. PC Format: [Name] [AM 10:30] Message
    const pcRegex = /^\[([^\]]+)\]\s*\[((?:오전|오후|AM|PM)\s*\d{1,2}:\d{2})\]\s*(.+)$/;

    // 3. User Provided Format: 9/1/25 오후 2:52, 전가영 : Hoxy
    // Pattern: M/D/YY (or YYYY) AM/PM H:MM, Name : Message
    const userRegex = /^(\d{1,2}\/\d{1,2}\/\d{2,4}\s+(?:오전|오후|AM|PM)\s+\d{1,2}:\d{2}),\s*([^:]+)\s*:\s*(.+)$/;

    // Date-only lines: --------------- 2023년 10월 25일 수요일 ---------------
    const dateLineRegex = /^-?:?\s*(\d{4}년\s*\d{1,2}월\s*\d{1,2}일)\s*.*-?:?$/;

    let currentDateStr = "";

    for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;

        // Check for Date Line
        const dateMatch = trimmed.match(dateLineRegex);
        if (dateMatch) {
            currentDateStr = dateMatch[1];
            continue;
        }

        // Try User Format
        const userMatch = trimmed.match(userRegex);
        if (userMatch) {
            const [_, datePart, sender, content] = userMatch;
            const parsedDate = parseKoreanDate(datePart);
            if (parsedDate) {
                members.add(sender.trim());
                messages.push({
                    date: parsedDate,
                    sender: sender.trim(),
                    content: content.trim()
                });
            }
            continue;
        }

        // Try Mobile Format
        const mobileMatch = trimmed.match(mobileRegex);
        if (mobileMatch) {
            const [_, datePart, sender, content] = mobileMatch;
            const parsedDate = parseKoreanDate(datePart);
            if (parsedDate) {
                members.add(sender.trim());
                messages.push({
                    date: parsedDate,
                    sender: sender.trim(),
                    content: content.trim()
                });
            } else {
                console.warn("Parsed mobile regex but failed date:", datePart);
            }
            continue;
        }

        // Try PC Format
        const pcMatch = trimmed.match(pcRegex);
        if (pcMatch) {
            const [_, sender, timePart, content] = pcMatch;

            let fullDateStr = currentDateStr ? `${currentDateStr} ${timePart}` : timePart;

            const parsedDate = parseKoreanDate(fullDateStr);
            if (parsedDate) {
                members.add(sender.trim());
                messages.push({
                    date: parsedDate,
                    sender: sender.trim(),
                    content: content.trim()
                });
            } else {
                console.warn("Parsed PC regex but failed date:", fullDateStr);
            }
            continue;
        }


        // Debug: Log non-matching lines to help debug
        if (!trimmed.match(dateLineRegex) && !messages.length) {
            if (result.unmatchedLines && result.unmatchedLines.length < 5) {
                result.unmatchedLines.push(trimmed);
            }
        }

        // Multiline handling: If a line doesn't match new message, it might be continuation of previous
        if (messages.length > 0) {
            messages[messages.length - 1].content += `\n${trimmed}`;
        }
    }

    return { messages, members, error: messages.length === 0 && result.unmatchedLines ? result.unmatchedLines.join('\n') : undefined };
}

function parseKoreanDate(dateStr: string): Date | null {
    try {
        // Handle "9/1/25 오후 2:52"
        if (dateStr.includes('/')) {
            const parts = dateStr.trim().split(/\s+/);
            if (parts.length >= 3) {
                const datePart = parts[0];
                const meridian = parts[1];
                const timePart = parts[2];

                const [m, d, y] = datePart.split('/').map(Number);
                let year = y;
                if (year < 100) year += 2000;

                let [h, min] = timePart.split(':').map(Number);
                if (meridian === '오후' && h < 12) h += 12;
                if (meridian === '오전' && h === 12) h = 0;
                if (meridian === 'PM' && h < 12) h += 12;
                if (meridian === 'AM' && h === 12) h = 0;

                return new Date(year, m - 1, d, h, min);
            }
        }

        // Standard Korean Format
        let standard = dateStr
            .replace(/년/g, '-')
            .replace(/월/g, '-')
            .replace(/일/g, '')
            .replace(/\./g, '-')
            .replace(/오전/g, 'AM')
            .replace(/오후/g, 'PM')
            .replace(/,/g, '');

        standard = standard.replace(/-+/g, '-').replace(/\s+/g, ' ').trim();
        const parts = standard.match(/(\d{4})-(\d{1,2})-(\d{1,2})\s*(AM|PM)\s*(\d{1,2}):(\d{2})/);

        if (parts) {
            let [_, y, m, d, mer, h, min] = parts;
            let hour = parseInt(h, 10);
            if (mer === 'PM' && hour < 12) hour += 12;
            if (mer === 'AM' && hour === 12) hour = 0;

            return new Date(parseInt(y), parseInt(m) - 1, parseInt(d), hour, parseInt(min));
        }

        // PC Time only fallback (simplified)
        const timeOnly = standard.match(/(AM|PM)\s*(\d{1,2}):(\d{2})/);
        if (timeOnly) return null;

        return new Date(standard);
    } catch (e) {
        return null;
    }
}
