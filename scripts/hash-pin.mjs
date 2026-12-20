// Uso: npm run hash-pin <senha>   -> imprime o hash para colar na coluna PIN_Hash da aba Vendedores
import { hashPin } from "../lib/auth-crypto.js";
const pin = process.argv[2];
if (!pin || pin.length < 6) { console.error("Informe uma senha com 6+ caracteres: npm run hash-pin minhaSenha"); process.exit(1); }
console.log(hashPin(pin));
