const APP_NAME: string = "PaySync";

function startMessage(name: string, version: string): string {
  return `🚀 ${name} server initialized (Node ${version})`;
}

console.log(startMessage(APP_NAME, process.version));