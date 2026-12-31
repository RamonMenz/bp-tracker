import { readFileSync } from 'node:fs';
import path from 'node:path';

import { PRIVACY_POLICY_URL } from './legal';

const read = (file: string) => readFileSync(path.resolve(__dirname, '../..', file), 'utf8');

const policy = read('public/privacidade.html')
  .replace(/<!--[\s\S]*?-->/g, '')
  .replace(/<style>[\s\S]*?<\/style>/, '')
  .replace(/<[^>]+>/g, '')
  .replace(/\s+/g, ' ');

/** Trecho da política que explica cada campo gravado. Campo novo nas rules: explique-o lá e aqui. */
const EXPLAINED_IN: Record<string, string> = {
  displayName: 'nome, endereço de e-mail e endereço da foto do perfil',
  email: 'nome, endereço de e-mail e endereço da foto do perfil',
  photoURL: 'nome, endereço de e-mail e endereço da foto do perfil',
  timezone: 'fuso horário do aparelho',
  reminderTimes: 'horários de lembrete que você escolheu',
  notificationsEnabled: 'lembretes estão ativados',
  privacyConsent: 'a versão da política que você aceitou e a data e hora do aceite',
  systolic: 'pressão sistólica',
  diastolic: 'pressão diastólica',
  pulse: 'pulso (opcional)',
  measuredAt: 'data e hora da medição',
  createdAt: 'data e hora do registro',
  note: 'observação livre (opcional)',
  source: 'como a medição foi registrada (digitada, por voz ou por fotografia)',
  sessionReadings: 'as duas leituras',
};
/** Só controle interno: quando o perfil mudou pela última vez. */
const NOT_EXPLAINED = ['updatedAt'];

function fieldsOf(rulesFunction: string): string[] {
  const body = read('firestore.rules').split(`function ${rulesFunction}(d)`)[1] ?? '';
  const list = /hasOnly\(\[([^\]]+)\]\)/.exec(body)?.[1] ?? '';
  return [...list.matchAll(/'(\w+)'/g)].map(([, field]) => field ?? '');
}

describe('política de privacidade', () => {
  it('explica todos os campos que o app grava no perfil e nas medições', () => {
    const fields = [...fieldsOf('validProfile'), ...fieldsOf('validReading')];
    expect(fields).toEqual(expect.arrayContaining(['email', 'systolic']));

    const missing = fields.filter(
      (field) => !NOT_EXPLAINED.includes(field) && !policy.includes(EXPLAINED_IN[field] ?? `campo ${field}`),
    );
    expect(missing).toEqual([]);
  });

  it('diz o que continua guardado depois de sair ou de excluir a conta', () => {
    expect(policy).toContain('alguma medição feita nesse navegador ainda não foi enviada: aí a cópia fica');
    expect(policy).toContain('Se você só fechar a página, sem sair, ela também fica');
    expect(policy).toContain('o que você está digitando em uma nova medição ou ao corrigir uma');
    expect(policy).toContain('fica também uma cópia da primeira');
    expect(policy).toContain('30 minutos depois da última mudança');
    expect(policy).toContain('um registro vazio com o identificador interno da conta excluída');
  });

  it('não esconde que o relatório de erro leva o identificador da conta', () => {
    expect(policy).toContain('Ele pode conter também o identificador interno da sua conta');
  });

  it('fica no endereço que o app abre', () => {
    const { pathname, protocol } = new URL(PRIVACY_POLICY_URL);
    expect(protocol).toBe('https:');
    expect(read(`public${pathname}`)).toContain('<title>Política de Privacidade — Aferi</title>');
  });

  it('não cita serviços que o app não usa hoje', () => {
    expect(policy).not.toMatch(/Cloud Functions|Cloud Messaging|token de push/i);
  });
});
