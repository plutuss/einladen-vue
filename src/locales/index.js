import ru from './ru.json'
import uk from './uk.json'
import { config } from '../config'

const locales = { ru, uk }
export const language = Object.hasOwn(locales, config.language) ? config.language : 'ru'
export const messages = locales[language]
