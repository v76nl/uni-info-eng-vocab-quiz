export interface QuizItem {
    word: string;
    definition: string;
}

const SHEET_ERROR_PATTERN = /^#(VALUE|REF|NAME|DIV\/0|N\/A|ERROR|NUM|NULL)!$/i;

function splitCsvLine(line: string): string[] {
    const fields: string[] = [];
    let current = "";
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
        const char = line[i];

        if (char === '"') {
            if (inQuotes && line[i + 1] === '"') {
                current += '"';
                i++;
            } else {
                inQuotes = !inQuotes;
            }
        } else if (char === "," && !inQuotes) {
            fields.push(current);
            current = "";
        } else {
            current += char;
        }
    }

    fields.push(current);
    return fields;
}

function isValidField(value: string): boolean {
    return value.length > 0 && !SHEET_ERROR_PATTERN.test(value);
}

export function parseCSV(text: string): QuizItem[] {
    const lines = text
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line.length > 0);

    const dataLines = lines.slice(1);
    const items: QuizItem[] = [];

    for (const line of dataLines) {
        const columns = splitCsvLine(line);
        const word = (columns[0] ?? "").trim();
        const definition = (columns[1] ?? "").trim();

        // 空行やGOOGLETRANSLATE関数等のエラー行(#VALUE!等)を除外
        if (isValidField(word) && isValidField(definition)) {
            items.push({ word, definition });
        }
    }

    return items;
}

export async function fetchQuizData(csvUrl: string): Promise<QuizItem[]> {
    const response = await fetch(csvUrl);
    if (!response.ok) {
        throw new Error(`CSV fetch failed: ${response.status}`);
    }
    const csvText = await response.text();
    return parseCSV(csvText);
}
