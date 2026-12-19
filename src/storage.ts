const DEFAULT_WEIGHT = 10;
const MIN_WEIGHT = 1;
const MAX_WEIGHT = 20;

export type WeightMap = Record<string, number>;

function parseWeightMap(raw: string | null): WeightMap | null {
    if (!raw) return null;
    try {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
            return parsed as WeightMap;
        }
    } catch {
        return null;
    }
    return null;
}

export class WeightStore {
    private weights: WeightMap = {};
    private readonly storageKey: string;
    private readonly legacyKey?: string;

    constructor(storageKey: string, legacyKey?: string) {
        this.storageKey = storageKey;
        this.legacyKey = legacyKey;
    }

    load(): void {
        const existing = localStorage.getItem(this.storageKey);
        if (existing !== null) {
            this.weights = parseWeightMap(existing) ?? {};
            return;
        }

        // 旧キーの学習履歴がある場合のみ初回移行する
        if (this.legacyKey) {
            const migrated = parseWeightMap(localStorage.getItem(this.legacyKey));
            if (migrated) {
                this.weights = migrated;
                this.save();
                return;
            }
        }

        this.weights = {};
    }

    private save(): void {
        localStorage.setItem(this.storageKey, JSON.stringify(this.weights));
    }

    get(word: string): number {
        return this.weights[word] !== undefined ? this.weights[word] : DEFAULT_WEIGHT;
    }

    update(word: string, isCorrect: boolean): void {
        const currentWeight = this.get(word);
        if (isCorrect) {
            this.weights[word] = Math.max(MIN_WEIGHT, Math.floor(currentWeight / 2));
        } else {
            this.weights[word] = Math.min(MAX_WEIGHT, currentWeight + 5);
        }
        this.save();
    }
}
