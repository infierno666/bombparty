export async function loadCSV(path) {
    const response = await fetch(path);
    const text = await response.text();

    return text
        .split("\n")
        .map(line => line.trim())
        .filter(line => line.length > 0);
}
