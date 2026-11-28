import { Pipe, PipeTransform } from '@angular/core';

const formatter = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 });

/** Affiche un montant en dinars : {{ 1250 | dt }} → « 1 250 DT ». */
@Pipe({ name: 'dt' })
export class DtPipe implements PipeTransform {
  transform(value: number | null | undefined): string {
    return `${formatter.format(Number(value) || 0)} DT`;
  }
}
