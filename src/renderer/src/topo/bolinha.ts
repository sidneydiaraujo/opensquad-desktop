// A bolinha com a letra da conta (a mesma da aba do quadro, F5a): nas filas da ilha e no "Novo quadro".

/** Cheia; conta do trabalho, so o contorno (F5a). O desenho e o `.ilha-mono` de estilos/uso.css. */
export const classeDaBolinha = (cheia: boolean): string => (cheia ? 'ilha-mono' : 'ilha-mono ilha-mono-vazia')
