import '@testing-library/jest-dom/vitest'
import 'fake-indexeddb/auto'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

// El navegador simulat (jsdom) no implementa els diàlegs ni el desplaçament de la pàgina.
HTMLDialogElement.prototype.showModal = function () {
  this.open = true
}
window.scrollTo = vi.fn()

afterEach(() => {
  cleanup()
})
