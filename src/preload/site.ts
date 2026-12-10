// Ponte dos quadros de site (CG-D, D91): so repassa. Nenhuma regra mora aqui; o main confere tudo.
import { ipcRenderer, type IpcRendererEvent } from 'electron'
import { IPC_SITE, type EventoSite, type SiteApi } from '../shared/ipcSite'

export const apiSite: SiteApi = {
  criar: (qual, conta, posicao) => ipcRenderer.invoke(IPC_SITE.criar, { qual, conta, posicao }),
  remover: (id) => ipcRenderer.invoke(IPC_SITE.remover, { id }),
  mover: (id, caixa) => ipcRenderer.invoke(IPC_SITE.mover, { id, caixa }),
  mostrar: (id, retangulo, zoom) => ipcRenderer.invoke(IPC_SITE.mostrar, { id, retangulo, zoom }),
  esconder: (id) => ipcRenderer.invoke(IPC_SITE.esconder, { id }),
  dormir: (id) => ipcRenderer.invoke(IPC_SITE.dormir, { id }),
  recarregar: (id) => ipcRenderer.invoke(IPC_SITE.recarregar, { id }),
  aoEstado: (cb) => {
    // entrega so o dado, nunca o objeto `event`
    const ouvinte = (_evento: IpcRendererEvent, evento: EventoSite): void => cb(evento)
    ipcRenderer.on(IPC_SITE.estado, ouvinte)
    return () => {
      ipcRenderer.removeListener(IPC_SITE.estado, ouvinte)
    }
  },
}
