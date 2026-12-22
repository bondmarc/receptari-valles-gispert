/** Petició rebutjada. El missatge s'ensenya tal qual a l'usuari. */
export class ErrorPeticio extends Error {
  readonly estat: number

  constructor(estat: number, missatge: string) {
    super(missatge)
    this.estat = estat
  }
}
