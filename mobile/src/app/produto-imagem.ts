export function imagemProduto(
  nome: string | null | undefined,
  imagem: string | null | undefined,
  supermercado: string | null | undefined,
): string {
  const imagemSalva = imagem?.trim();
  if (imagemSalva) return imagemSalva;

  const normalizar = (valor: string | null | undefined) => (valor || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
  const nomeNormalizado = normalizar(nome);
  const lojaNormalizada = normalizar(supermercado);

  const lojaJorge = lojaNormalizada === 'sao jorge super';
  const lojaQuaresma = lojaNormalizada === 'quaresma';

  if (lojaQuaresma && nomeNormalizado === 'arroz') return 'assets/arroz-tio-joao-1kg.png';
  if ((lojaJorge || lojaQuaresma) && nomeNormalizado === 'feijao preto') return 'assets/feijao-fugini.png';
  if ((lojaJorge || lojaQuaresma) && nomeNormalizado === 'feijao rajado') return 'assets/feijao-kicaldo.png';
  if (lojaJorge && nomeNormalizado === 'queijo') return 'assets/queijo-itambe.png';
  if (lojaJorge && nomeNormalizado === 'cafe 3 coracoes') return 'assets/cafe-3coracoes.png';
  return '';
}
