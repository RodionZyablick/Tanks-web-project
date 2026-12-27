/** Загруженная модель. Устройство знает только сцена, компоненты передают её как есть. */
export type TankModel = { readonly name: string };
/** Скачивает модель танка. Повторный вызов отдаёт тот же файл. */
export function load(): Promise<TankModel>;
