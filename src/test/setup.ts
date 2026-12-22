import '@testing-library/jest-dom/vitest'
import 'fake-indexeddb/auto'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

// Les proves del servidor s'executen sense navegador simulat.
const hiHaNavegador = typeof window !== 'undefined'

// El navegador simulat (jsdom) no implementa els diàlegs ni el desplaçament de la pàgina.
if (hiHaNavegador) {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }
  window.scrollTo = vi.fn()
}
// Tampoc no pot donar una adreça a una imatge en memòria.
URL.createObjectURL = () => 'blob:prova'
URL.revokeObjectURL = () => undefined

afterEach(() => {
  if (hiHaNavegador) cleanup()
})
