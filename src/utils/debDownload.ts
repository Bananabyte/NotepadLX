export const DEB_FILE_NAME = 'notepadlx_1.3.0_all.deb';
const DEB_URL = `/downloads/${DEB_FILE_NAME}`;
const DEB_MAGIC = '!<arch>\n';

export type DebDownloadResult =
  | { ok: true; sizeBytes: number }
  | { ok: false; reason: string };

/**
 * Baixa o pacote .deb verificando a assinatura binária real ("!<arch>\n").
 * Isso impede que o navegador salve silenciosamente uma página HTML de erro
 * ou redirecionamento com extensão .deb.
 */
export async function downloadDebPackage(): Promise<DebDownloadResult> {
  try {
    const res = await fetch(DEB_URL, {
      cache: 'no-store',
      credentials: 'same-origin',
    });

    if (!res.ok) {
      return {
        ok: false,
        reason: `Servidor respondeu HTTP ${res.status} ao buscar o pacote .deb.`,
      };
    }

    const buffer = await res.arrayBuffer();
    const bytes = new Uint8Array(buffer);

    if (bytes.length < 1000) {
      return {
        ok: false,
        reason: 'Arquivo baixado está vazio ou incompleto.',
      };
    }

    const header = new TextDecoder('ascii').decode(bytes.slice(0, 8));
    if (header !== DEB_MAGIC) {
      return {
        ok: false,
        reason:
          'O ambiente de hospedagem retornou uma página HTML/redirecionamento em vez do binário .deb. Gere o pacote pelo GitHub Releases ou rode "npm run build:deb".',
      };
    }

    const blob = new Blob([buffer], { type: 'application/vnd.debian.binary-package' });
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = DEB_FILE_NAME;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);

    return { ok: true, sizeBytes: bytes.length };
  } catch (err) {
    return {
      ok: false,
      reason: err instanceof Error ? err.message : 'Falha de rede ao baixar o pacote .deb.',
    };
  }
}
