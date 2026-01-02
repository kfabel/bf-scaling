export default class Queue<T> {
    private items: T[] = [];

    enqueue(item: T): void {
        this.items.push(item);
    }

    dequeue(): T | null {
        return this.items.shift() || null;
    }

    peek(): T | null {
        return this.items[0] || null;
    }

    get size(): number {
        return this.items.length;
    }

    isEmpty(): boolean {
        return this.items.length == 0;
    }

    clear(): void {
        this.items = [];
    }
}