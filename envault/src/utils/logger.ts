export const cliColors = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  red: '\x1b[31m',
};

export class Logger {
  public static info(message: string): void {
    console.log(`${cliColors.blue}ℹ${cliColors.reset} ${message}`);
  }

  public static success(message: string): void {
    console.log(`${cliColors.green}✔${cliColors.reset} ${message}`);
  }

  public static warn(message: string): void {
    console.log(`${cliColors.yellow}⚠️${cliColors.reset} ${message}`);
  }

  public static error(message: string): void {
    console.error(`${cliColors.red}✖ Error:${cliColors.reset} ${message}`);
  }

  public static header(title: string): void {
    const horizontalLine = '━'.repeat(title.length + 4);
    console.log(`\n${cliColors.magenta}${cliColors.bold}${horizontalLine}`);
    console.log(`  ${title}  `);
    console.log(`${horizontalLine}${cliColors.reset}\n`);
  }

  public static code(text: string): void {
    console.log(`${cliColors.dim}${text}${cliColors.reset}`);
  }
}
