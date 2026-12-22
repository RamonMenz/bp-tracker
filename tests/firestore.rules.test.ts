import { readFileSync } from 'node:fs';
import path from 'node:path';

import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  collection,
  deleteDoc,
  disableNetwork,
  doc,
  enableNetwork,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';

import { accountDeletionDocPath, devicesCollectionPath, readingsCollectionPath, readingDocPath, userDocPath } from '@/lib/firestore-paths';

const ALICE = 'alice-uid';
const BOB = 'bob-uid';

// Data fixa no passado: measuredAt no futuro é rejeitado pelas rules.
const MEASURED_AT = Timestamp.fromDate(new Date('2026-01-15T10:00:00.000Z'));

let testEnv: RulesTestEnvironment;

/** As rules exigem provedor google.com; o token padrão do emulador vem como 'custom'. */
function asGoogleUser(uid: string) {
  return testEnv.authenticatedContext(uid, {
    firebase: { sign_in_provider: 'google.com', identities: {} },
  });
}

function validReading(): Record<string, unknown> {
  return {
    systolic: 120,
    diastolic: 80,
    pulse: 70,
    measuredAt: MEASURED_AT,
    createdAt: serverTimestamp(),
    note: null,
    source: 'manual',
  };
}

function validProfile(): Record<string, unknown> {
  return {
    displayName: 'Alice',
    email: 'alice@example.com',
    photoURL: null,
    timezone: 'America/Sao_Paulo',
    reminderTimes: ['08:00', '14:00', '20:00'],
    notificationsEnabled: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: 'demo-aferi-task11',
    firestore: {
      rules: readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8'),
      host: '127.0.0.1',
      port: 8080,
    },
  });
});

afterAll(async () => {
  await testEnv?.cleanup();
});

beforeEach(async () => {
  await testEnv.clearFirestore();

  // Semeia dados da Alice ignorando as rules, para que os testes de acesso do Bob
  // falhem por permissão e não por documento inexistente.
  await testEnv.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await setDoc(doc(db, `users/${ALICE}`), {
      ...validProfile(),
      createdAt: MEASURED_AT,
      updatedAt: MEASURED_AT,
    });
    await setDoc(doc(db, `users/${ALICE}/readings/reading-1`), {
      ...validReading(),
      createdAt: MEASURED_AT,
    });
    await setDoc(doc(db, `schedules/${ALICE}`), {
      nextRunAt: MEASURED_AT,
      timezone: 'America/Sao_Paulo',
      reminderTimes: ['08:00'],
      tokens: [],
      lastSentAt: null,
    });
  });
});

describe('caminho feliz — as rules não são apenas "negue tudo"', () => {
  it('permite que o dono leia o próprio perfil', async () => {
    const db = asGoogleUser(ALICE).firestore();
    await assertSucceeds(getDoc(doc(db, `users/${ALICE}`)));
  });

  it('permite que o dono crie uma medição válida', async () => {
    const db = asGoogleUser(ALICE).firestore();
    await assertSucceeds(setDoc(doc(db, `users/${ALICE}/readings/nova`), validReading()));
  });

  it('permite que o dono liste as próprias medições (usado pelo histórico e pelo export)', async () => {
    const db = asGoogleUser(ALICE).firestore();
    await assertSucceeds(getDocs(collection(db, `users/${ALICE}/readings`)));
  });

  it('aceita medição sem pulse e sem note — ambos são opcionais no modelo', async () => {
    const db = asGoogleUser(ALICE).firestore();
    await assertSucceeds(
      setDoc(doc(db, `users/${ALICE}/readings/sem-opcionais`), {
        systolic: 118,
        diastolic: 76,
        measuredAt: MEASURED_AT,
        createdAt: serverTimestamp(),
        source: 'manual',
      }),
    );
  });

  it('permite que o dono apague a própria medição', async () => {
    const db = asGoogleUser(ALICE).firestore();
    await assertSucceeds(deleteDoc(doc(db, `users/${ALICE}/readings/reading-1`)));
  });

  // updateDoc (não setDoc): é o método que readings.repo.ts realmente usa (updateReading), e é
  // um merge — só o campo passado muda, o resto do documento (createdAt incluso) vem do que já
  // estava salvo. A rule de update compara request.resource.data.createdAt (o resultado do merge)
  // com resource.data.createdAt (o valor já salvo); os dois batem porque nenhum dos dois mudou.
  it('permite que o dono corrija um campo válido da própria medição (note)', async () => {
    const db = asGoogleUser(ALICE).firestore();
    await assertSucceeds(updateDoc(doc(db, `users/${ALICE}/readings/reading-1`), { note: 'Corrigido.' }));
  });
});

describe('isolamento por uid', () => {
  it('nega que o usuário B leia uma medição de A', async () => {
    const db = asGoogleUser(BOB).firestore();
    await assertFails(getDoc(doc(db, `users/${ALICE}/readings/reading-1`)));
  });

  it('nega que o usuário B liste as medições de A', async () => {
    const db = asGoogleUser(BOB).firestore();
    await assertFails(getDocs(collection(db, `users/${ALICE}/readings`)));
  });

  it('nega que o usuário B escreva uma medição na conta de A', async () => {
    const db = asGoogleUser(BOB).firestore();
    await assertFails(setDoc(doc(db, `users/${ALICE}/readings/injetada`), validReading()));
  });

  it('nega que o usuário B apague uma medição de A', async () => {
    const db = asGoogleUser(BOB).firestore();
    await assertFails(deleteDoc(doc(db, `users/${ALICE}/readings/reading-1`)));
  });

  it('nega que o usuário B dê update numa medição de A', async () => {
    const db = asGoogleUser(BOB).firestore();
    await assertFails(updateDoc(doc(db, `users/${ALICE}/readings/reading-1`), { note: 'Invadido.' }));
  });

  it('nega que o usuário B leia o perfil de A', async () => {
    const db = asGoogleUser(BOB).firestore();
    await assertFails(getDoc(doc(db, `users/${ALICE}`)));
  });

  it('nega leitura para quem não está autenticado', async () => {
    const db = testEnv.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(db, `users/${ALICE}/readings/reading-1`)));
  });

  it('nega acesso a sessão que não veio do provedor Google', async () => {
    const db = testEnv
      .authenticatedContext(ALICE, { firebase: { sign_in_provider: 'password', identities: {} } })
      .firestore();
    await assertFails(getDoc(doc(db, `users/${ALICE}`)));
  });
});

describe('enumeração de contas', () => {
  it('nega o list na coleção users mesmo para usuário autenticado', async () => {
    const db = asGoogleUser(ALICE).firestore();
    await assertFails(getDocs(collection(db, 'users')));
  });
});

describe('validação de medições', () => {
  it('nega sistólica fora do range (999)', async () => {
    const db = asGoogleUser(ALICE).firestore();
    await assertFails(
      setDoc(doc(db, `users/${ALICE}/readings/fora-de-range`), { ...validReading(), systolic: 999 }),
    );
  });

  it('nega diastólica maior que a sistólica', async () => {
    const db = asGoogleUser(ALICE).firestore();
    await assertFails(
      setDoc(doc(db, `users/${ALICE}/readings/invertida`), {
        ...validReading(),
        systolic: 110,
        diastolic: 120,
      }),
    );
  });

  it('nega campo extra não declarado (isAdmin) injetado na medição', async () => {
    const db = asGoogleUser(ALICE).firestore();
    await assertFails(
      setDoc(doc(db, `users/${ALICE}/readings/campo-extra`), {
        ...validReading(),
        isAdmin: true,
      }),
    );
  });

  it('nega measuredAt no futuro', async () => {
    const db = asGoogleUser(ALICE).firestore();
    const future = Timestamp.fromDate(new Date(Date.now() + 60 * 60 * 1000));
    await assertFails(
      setDoc(doc(db, `users/${ALICE}/readings/futuro`), { ...validReading(), measuredAt: future }),
    );
  });

  it('nega createdAt forjado pelo cliente — auditoria só com serverTimestamp', async () => {
    const db = asGoogleUser(ALICE).firestore();
    await assertFails(
      setDoc(doc(db, `users/${ALICE}/readings/createdat-forjado`), {
        ...validReading(),
        createdAt: Timestamp.fromDate(new Date('2020-01-01T00:00:00.000Z')),
      }),
    );
  });

  it('nega pulse fora do range', async () => {
    const db = asGoogleUser(ALICE).firestore();
    await assertFails(
      setDoc(doc(db, `users/${ALICE}/readings/pulso-invalido`), { ...validReading(), pulse: 300 }),
    );
  });
});

describe('sessionReadings — leituras individuais de uma sessão de duas medições', () => {
  const FIRST = { systolic: 120, diastolic: 80, pulse: 70 };
  const SECOND = { systolic: 130, diastolic: 90, pulse: 80 };
  const READING_PATH = `users/${ALICE}/readings/reading-1`;

  it('continua aceitando medição criada sem o campo (medição única)', async () => {
    const db = asGoogleUser(ALICE).firestore();
    await assertSucceeds(setDoc(doc(db, `users/${ALICE}/readings/sem-sessao`), validReading()));
  });

  it('permite que o dono atualize a própria medição com a média e as duas leituras', async () => {
    const db = asGoogleUser(ALICE).firestore();
    await assertSucceeds(
      updateDoc(doc(db, READING_PATH), {
        systolic: 125,
        diastolic: 85,
        pulse: 75,
        sessionReadings: [FIRST, { systolic: 130, diastolic: 90 }],
      }),
    );
  });

  it('permite gravar sessionReadings null', async () => {
    const db = asGoogleUser(ALICE).firestore();
    await assertSucceeds(updateDoc(doc(db, READING_PATH), { sessionReadings: null }));
  });

  it('nega sessão com uma leitura só', async () => {
    const db = asGoogleUser(ALICE).firestore();
    await assertFails(updateDoc(doc(db, READING_PATH), { sessionReadings: [FIRST] }));
  });

  it('nega sessão com três leituras', async () => {
    const db = asGoogleUser(ALICE).firestore();
    await assertFails(updateDoc(doc(db, READING_PATH), { sessionReadings: [FIRST, SECOND, FIRST] }));
  });

  it('nega leitura da sessão com chave extra', async () => {
    const db = asGoogleUser(ALICE).firestore();
    await assertFails(
      updateDoc(doc(db, READING_PATH), { sessionReadings: [FIRST, { ...SECOND, isAdmin: true }] }),
    );
  });

  it('nega leitura da sessão fora da faixa', async () => {
    const db = asGoogleUser(ALICE).firestore();
    await assertFails(
      updateDoc(doc(db, READING_PATH), { sessionReadings: [FIRST, { ...SECOND, systolic: 999 }] }),
    );
  });

  it('nega leitura da sessão com sistólica menor ou igual à diastólica', async () => {
    const db = asGoogleUser(ALICE).firestore();
    await assertFails(
      updateDoc(doc(db, READING_PATH), {
        sessionReadings: [FIRST, { systolic: 90, diastolic: 90, pulse: 70 }],
      }),
    );
  });

  it('nega sessionReadings como map em vez de list', async () => {
    const db = asGoogleUser(ALICE).firestore();
    await assertFails(updateDoc(doc(db, READING_PATH), { sessionReadings: { 0: FIRST, 1: SECOND } }));
  });

  it('nega que o usuário B grave sessionReadings numa medição de A', async () => {
    const db = asGoogleUser(BOB).firestore();
    await assertFails(updateDoc(doc(db, READING_PATH), { sessionReadings: [FIRST, SECOND] }));
  });
});

describe.each(['manual', 'photo', 'voice'])('TASK-11 — origem %s', source => {
  const ownPath = `users/${ALICE}/readings/assisted`;
  async function createOwned() {
    const db = asGoogleUser(ALICE).firestore();
    await assertSucceeds(setDoc(doc(db, ownPath), { ...validReading(), source }));
    return db;
  }
  it('cria/lê/lista e edita sem reclassificar origem ou alterar createdAt', async () => {
    const db = await createOwned();
    const before = await assertSucceeds(getDoc(doc(db, ownPath)));
    await assertSucceeds(updateDoc(doc(db, ownPath), { note: 'Sintético', systolic: 130 }));
    const after = await assertSucceeds(getDoc(doc(db, ownPath)));
    expect(after.get('source')).toBe(source);
    expect(after.get('createdAt')).toEqual(before.get('createdAt'));
    await assertSucceeds(getDocs(collection(db, `users/${ALICE}/readings`)));
  });
  it('preserva sessão válida na atualização e rejeita mídia em detalhe', async () => {
    const db = await createOwned();
    const first = { systolic: 120, diastolic: 80, pulse: 70 };
    const second = { systolic: 130, diastolic: 90, pulse: 80 };
    await assertSucceeds(updateDoc(doc(db, ownPath), { systolic: 125, diastolic: 85,
      pulse: 75, sessionReadings: [first, second] }));
    await assertFails(updateDoc(doc(db, ownPath), { sessionReadings: [first, { ...second, audio: 'SENTINELA' }] }));
    await assertSucceeds(updateDoc(doc(db, ownPath), { sessionReadings: null }));
  });
  it.each(['image', 'audio', 'transcript', 'rawText', 'confidence', 'confirmed'])('rejeita campo extra %s em criação e update', async key => {
    const db = await createOwned();
    await assertFails(setDoc(doc(db, `users/${ALICE}/readings/extra`), {
      ...validReading(), source, [key]: 'SENTINELA',
    }));
    await assertFails(updateDoc(doc(db, ownPath), { [key]: 'SENTINELA' }));
  });
  it('nega leitura/lista/criação/update/exclusão de outra conta e acesso anônimo', async () => {
    await createOwned();
    const bob = asGoogleUser(BOB).firestore();
    await assertFails(getDoc(doc(bob, ownPath)));
    await assertFails(getDocs(collection(bob, `users/${ALICE}/readings`)));
    await assertFails(setDoc(doc(bob, `users/${ALICE}/readings/injected`), { ...validReading(), source }));
    await assertFails(updateDoc(doc(bob, ownPath), { note: 'SENTINELA' }));
    await assertFails(deleteDoc(doc(bob, ownPath)));
    await assertFails(getDoc(doc(testEnv.unauthenticatedContext().firestore(), ownPath)));
  });
  it('rejeita mudança de origem e de createdAt, mesmo pelo dono', async () => {
    const db = await createOwned();
    for (const changed of ['manual', 'photo', 'voice'].filter(value => value !== source)) {
      await assertFails(updateDoc(doc(db, ownPath), { source: changed }));
    }
    await assertFails(updateDoc(doc(db, ownPath), { createdAt: MEASURED_AT }));
  });
});
describe('TASK-11 — origens inválidas', () => {
  it.each(['cloud', '', null, 1])('rejeita origem %s', async source => {
    const db = asGoogleUser(ALICE).firestore();
    await assertFails(setDoc(doc(db, `users/${ALICE}/readings/invalid-source`), { ...validReading(), source }));
  });
});

describe('validação de perfil', () => {
  it('nega campo extra não declarado (isAdmin) injetado no perfil', async () => {
    const db = asGoogleUser(BOB).firestore();
    await assertFails(
      setDoc(doc(db, `users/${BOB}`), { ...validProfile(), isAdmin: true }),
    );
  });

  it('nega mais de 8 horários de lembrete', async () => {
    const db = asGoogleUser(BOB).firestore();
    await assertFails(
      setDoc(doc(db, `users/${BOB}`), {
        ...validProfile(),
        reminderTimes: ['1', '2', '3', '4', '5', '6', '7', '8', '9'],
      }),
    );
  });
});

describe('consentimento (privacyConsent) — LGPD art. 11, I', () => {
  const PAST = Timestamp.fromDate(new Date('2026-01-01T00:00:00.000Z'));

  it('permite que o dono grave o aceite com o horário do servidor', async () => {
    const db = asGoogleUser(ALICE).firestore();
    await assertSucceeds(
      setDoc(
        doc(db, `users/${ALICE}`),
        { privacyConsent: { version: '2026-10-01', acceptedAt: serverTimestamp() }, updatedAt: serverTimestamp() },
        { merge: true },
      ),
    );
  });

  it('permite o aceite já na criação do perfil, com o horário do servidor', async () => {
    const db = asGoogleUser(BOB).firestore();
    await assertSucceeds(
      setDoc(doc(db, `users/${BOB}`), {
        ...validProfile(),
        privacyConsent: { version: '2026-10-01', acceptedAt: serverTimestamp() },
      }),
    );
  });

  it('nega aceite antedatado (acceptedAt no passado, vindo do relógio do cliente)', async () => {
    const db = asGoogleUser(ALICE).firestore();
    await assertFails(
      setDoc(
        doc(db, `users/${ALICE}`),
        { privacyConsent: { version: '2026-10-01', acceptedAt: PAST }, updatedAt: serverTimestamp() },
        { merge: true },
      ),
    );
  });

  it('nega aceite antedatado já na criação do perfil', async () => {
    const db = asGoogleUser(BOB).firestore();
    await assertFails(
      setDoc(doc(db, `users/${BOB}`), {
        ...validProfile(),
        privacyConsent: { version: '2026-10-01', acceptedAt: PAST },
      }),
    );
  });

  it('nega chave extra dentro do map de aceite', async () => {
    const db = asGoogleUser(ALICE).firestore();
    await assertFails(
      setDoc(
        doc(db, `users/${ALICE}`),
        {
          privacyConsent: { version: '2026-10-01', acceptedAt: serverTimestamp(), scope: 'tudo' },
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      ),
    );
  });

  it('nega version maior que 32 caracteres', async () => {
    const db = asGoogleUser(ALICE).firestore();
    await assertFails(
      setDoc(
        doc(db, `users/${ALICE}`),
        { privacyConsent: { version: 'v'.repeat(33), acceptedAt: serverTimestamp() }, updatedAt: serverTimestamp() },
        { merge: true },
      ),
    );
  });

  it('nega que o usuário B grave o aceite na conta de A', async () => {
    const db = asGoogleUser(BOB).firestore();
    await assertFails(
      setDoc(
        doc(db, `users/${ALICE}`),
        { privacyConsent: { version: '2026-10-01', acceptedAt: serverTimestamp() }, updatedAt: serverTimestamp() },
        { merge: true },
      ),
    );
  });

  it('o merge de cada login (ensureUserProfile) passa e preserva o aceite já gravado', async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await updateDoc(doc(context.firestore(), `users/${ALICE}`), {
        privacyConsent: { version: '2026-10-01', acceptedAt: PAST },
      });
    });

    const db = asGoogleUser(ALICE).firestore();

    // Mesmo payload de writeUserProfile em login que não é o primeiro: sem privacyConsent.
    await assertSucceeds(
      setDoc(
        doc(db, `users/${ALICE}`),
        {
          displayName: 'Alice',
          email: 'alice@example.com',
          photoURL: null,
          timezone: 'America/Sao_Paulo',
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      ),
    );

    const snapshot = await getDoc(doc(db, `users/${ALICE}`));
    expect(snapshot.get('privacyConsent')).toEqual({ version: '2026-10-01', acceptedAt: PAST });
  });

  it('nega regravar um aceite existente com outro horário que não o do servidor', async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await updateDoc(doc(context.firestore(), `users/${ALICE}`), {
        privacyConsent: { version: '2026-10-01', acceptedAt: PAST },
      });
    });

    const db = asGoogleUser(ALICE).firestore();
    await assertFails(
      updateDoc(doc(db, `users/${ALICE}`), {
        privacyConsent: { version: '2026-10-01', acceptedAt: MEASURED_AT },
        updatedAt: serverTimestamp(),
      }),
    );
  });
});

describe('schedules — exclusivo do Admin SDK', () => {
  it('nega escrita direta do cliente no próprio schedules/{uid}', async () => {
    const db = asGoogleUser(ALICE).firestore();
    await assertFails(
      setDoc(doc(db, `schedules/${ALICE}`), {
        nextRunAt: MEASURED_AT,
        timezone: 'America/Sao_Paulo',
        reminderTimes: ['08:00'],
        tokens: [],
        lastSentAt: null,
      }),
    );
  });

  it('nega leitura do cliente no próprio schedules/{uid}', async () => {
    const db = asGoogleUser(ALICE).firestore();
    await assertFails(getDoc(doc(db, `schedules/${ALICE}`)));
  });

  it('nega que o cliente apague o próprio schedules/{uid}', async () => {
    const db = asGoogleUser(ALICE).firestore();
    await assertFails(deleteDoc(doc(db, `schedules/${ALICE}`)));
  });
});

describe('exclusão de conta', () => {
  const profile = userDocPath(ALICE);
  const reading = readingDocPath(ALICE, 'reading-1');
  const device = `${devicesCollectionPath(ALICE)}/aparelho-sintetico`;
  const marker = accountDeletionDocPath(ALICE);
  const validDevice = () => ({ token: 'sintetico', platform: 'android', lastSeenAt: serverTimestamp() });

  it('só o dono apaga perfil, medições e aparelhos, inclusive com a exclusão em curso', async () => {
    const owner = asGoogleUser(ALICE).firestore();
    const other = asGoogleUser(BOB).firestore();
    await assertSucceeds(setDoc(doc(owner, device), validDevice()));
    for (const document of [profile, reading, device]) {
      await assertFails(deleteDoc(doc(other, document)));
    }
    await assertSucceeds(setDoc(doc(owner, marker), {}));
    for (const document of [reading, device, profile]) {
      await assertSucceeds(deleteDoc(doc(owner, document)));
    }
    await testEnv.withSecurityRulesDisabled(async (context) => {
      for (const document of [profile, reading, device]) {
        expect((await getDoc(doc(context.firestore(), document))).exists()).toBe(false);
      }
    });
  });

  it('rejeita a medição que outra janela enfileirou offline e transmite só após a limpeza', async () => {
    const otherWindow = asGoogleUser(ALICE).firestore();
    const deletingWindow = asGoogleUser(ALICE).firestore();
    const lateReading = readingDocPath(ALICE, 'offline');
    await disableNetwork(otherWindow);
    const queuedWrite = setDoc(doc(otherWindow, lateReading), validReading());
    // Observe a conclusão imediatamente para evitar uma rejeição sem handler ao religar a rede.
    const outcome = queuedWrite.then(() => 'gravada', (error: { code: string }) => error.code);

    // Semeia o bloqueio separadamente para testar a proteção contra a corrida nas rules.
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), marker), {});
    });
    await assertSucceeds(deleteDoc(doc(deletingWindow, reading)));
    await assertSucceeds(deleteDoc(doc(deletingWindow, profile)));
    await enableNetwork(otherWindow);

    await expect(outcome).resolves.toBe('permission-denied');
    expect((await getDocs(collection(deletingWindow, readingsCollectionPath(ALICE)))).empty).toBe(true);
  });

  it('nega recriação do perfil e criação de aparelhos em outra janela depois da limpeza', async () => {
    const deletingWindow = asGoogleUser(ALICE).firestore();
    const otherWindow = asGoogleUser(ALICE).firestore();
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), marker), {});
    });
    await assertSucceeds(deleteDoc(doc(deletingWindow, profile)));
    await assertFails(setDoc(doc(otherWindow, profile), validProfile(), { merge: true }));
    await assertFails(setDoc(doc(otherWindow, device), validDevice()));
  });

  it('dois clientes podem retomar a limpeza do mesmo UID sem afetar outra conta', async () => {
    const first = asGoogleUser(ALICE).firestore();
    const second = asGoogleUser(ALICE).firestore();
    const other = asGoogleUser(BOB).firestore();
    const otherReading = readingDocPath(BOB, 'medicao');
    await assertSucceeds(setDoc(doc(other, otherReading), validReading()));
    await assertSucceeds(setDoc(doc(first, device), validDevice()));

    async function clean(db: typeof first): Promise<void> {
      await assertSucceeds(setDoc(doc(db, marker), {}));
      for (const document of [reading, device, profile]) {
        await assertSucceeds(deleteDoc(doc(db, document)));
      }
    }
    await Promise.all([clean(first), clean(second)]);

    expect((await getDocs(collection(first, readingsCollectionPath(ALICE)))).empty).toBe(true);
    expect((await getDocs(collection(second, devicesCollectionPath(ALICE)))).empty).toBe(true);
    expect((await getDoc(doc(second, profile))).exists()).toBe(false);
    expect((await getDoc(doc(other, otherReading))).exists()).toBe(true);
  });

  it('nega todos os updates depois do bloqueio e impede gravar dados no lote que o cria', async () => {
    const owner = asGoogleUser(ALICE).firestore();
    await assertSucceeds(setDoc(doc(owner, device), validDevice()));
    const batch = writeBatch(owner);
    batch.set(doc(owner, marker), {});
    batch.set(doc(owner, readingDocPath(ALICE, 'no-mesmo-lote')), validReading());
    await assertFails(batch.commit());

    await assertSucceeds(setDoc(doc(owner, marker), {}));
    await assertFails(updateDoc(doc(owner, profile), { updatedAt: serverTimestamp() }));
    await assertFails(updateDoc(doc(owner, reading), { note: 'Sintético' }));
    await assertFails(updateDoc(doc(owner, device), { lastSeenAt: serverTimestamp() }));
    await assertSucceeds(setDoc(doc(asGoogleUser(BOB).firestore(), userDocPath(BOB)), validProfile()));
  });

  it('restringe a marcação ao dono, sem conteúdo, remoção ou listagem', async () => {
    const owner = asGoogleUser(ALICE).firestore();
    const other = asGoogleUser(BOB).firestore();
    await assertFails(setDoc(doc(other, marker), {}));
    await assertFails(setDoc(doc(owner, marker), { extra: 'sintetico' }));
    await assertSucceeds(setDoc(doc(owner, marker), {}));
    await assertSucceeds(setDoc(doc(owner, marker), {}));
    await assertSucceeds(getDoc(doc(owner, marker)));
    await assertFails(getDoc(doc(other, marker)));
    await assertFails(getDoc(doc(testEnv.unauthenticatedContext().firestore(), marker)));
    await assertFails(getDocs(collection(owner, 'accountDeletions')));
    await assertFails(updateDoc(doc(owner, marker), { extra: 'sintetico' }));
    await assertFails(deleteDoc(doc(owner, marker)));
  });

  it.each(['extra/doc', 'readings/reading-1/extra/doc', 'devices/aparelho/extra/doc'])(
    'nega criação em caminhos que a limpeza não lista (%s)',
    async (nestedPath) => {
      const owner = asGoogleUser(ALICE).firestore();
      const nested = doc(owner, `${profile}/${nestedPath}`);
      await assertFails(setDoc(nested, validReading()));
      await assertFails(setDoc(nested, validDevice()));
      await assertFails(setDoc(nested, validProfile()));
      await assertFails(getDoc(nested));
      await assertFails(deleteDoc(nested));
    },
  );
});
