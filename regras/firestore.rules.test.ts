import { readFileSync } from 'node:fs'
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { collection, collectionGroup, deleteDoc, doc, getDoc, getDocs, setDoc, updateDoc } from 'firebase/firestore'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'

let env: RulesTestEnvironment

const asAna = () => env.authenticatedContext('ana').firestore()
const asBruno = () => env.authenticatedContext('bruno').firestore()
const asVisitor = () => env.unauthenticatedContext().firestore()

beforeAll(async () => {
  // Um projeto "demo-" existe só no emulador: nada aqui chega ao projeto de verdade.
  env = await initializeTestEnvironment({
    projectId: 'demo-quitai',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  })
})

beforeEach(async () => {
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore()
    await setDoc(doc(db, 'users/ana'), { tolerance: 500 })
    await setDoc(doc(db, 'users/ana/purchases/p1'), { name: 'Mercado' })
  })
})

afterAll(() => env.cleanup())

describe('dona dos dados', () => {
  it('lê o próprio documento e as próprias compras', async () => {
    await assertSucceeds(getDoc(doc(asAna(), 'users/ana')))
    await assertSucceeds(getDoc(doc(asAna(), 'users/ana/purchases/p1')))
    await assertSucceeds(getDocs(collection(asAna(), 'users/ana/purchases')))
  })

  it('cria, altera e apaga', async () => {
    await assertSucceeds(setDoc(doc(asAna(), 'users/ana/purchases/p2'), { name: 'Pizza' }))
    await assertSucceeds(updateDoc(doc(asAna(), 'users/ana'), { tolerance: 0 }))
    await assertSucceeds(deleteDoc(doc(asAna(), 'users/ana/purchases/p1')))
  })

  it('pode ter níveis mais fundos', async () => {
    await assertSucceeds(setDoc(doc(asAna(), 'users/ana/purchases/p1/notas/n1'), { text: 'ok' }))
  })
})

describe.each([
  ['outra pessoa logada', asBruno],
  ['quem não entrou', asVisitor],
])('%s', (_, as) => {
  it('não lê', async () => {
    await assertFails(getDoc(doc(as(), 'users/ana')))
    await assertFails(getDoc(doc(as(), 'users/ana/purchases/p1')))
    await assertFails(getDocs(collection(as(), 'users/ana/purchases')))
  })

  it('não escreve nem apaga', async () => {
    await assertFails(setDoc(doc(as(), 'users/ana'), { tolerance: 0 }))
    await assertFails(setDoc(doc(as(), 'users/ana/purchases/p2'), { name: 'Pizza' }))
    await assertFails(updateDoc(doc(as(), 'users/ana/purchases/p1'), { name: 'outro' }))
    await assertFails(deleteDoc(doc(as(), 'users/ana/purchases/p1')))
  })

  it('não lista os usuários nem as compras de todos', async () => {
    await assertFails(getDocs(collection(as(), 'users')))
    await assertFails(getDocs(collectionGroup(as(), 'purchases')))
  })
})

describe('fora da pasta do usuário', () => {
  it('ninguém lê nem escreve, mesmo logado', async () => {
    await assertFails(getDoc(doc(asAna(), 'geral/aviso')))
    await assertFails(setDoc(doc(asAna(), 'geral/aviso'), { text: 'oi' }))
    await assertFails(setDoc(doc(asAna(), 'purchases/p1'), { name: 'Mercado' }))
  })
})
