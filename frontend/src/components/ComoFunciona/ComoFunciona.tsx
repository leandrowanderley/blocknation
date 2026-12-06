export function ComoFunciona() {
  return (
    <section>
      <h2>Como funciona</h2>
      <h3>Lotes</h3>
      <ul>
        <li>O mural tem 20 × 20 células. Cada lote é um retângulo de até 10 × 10 células e vira um NFT com a imagem e o link do anunciante.</li>
        <li>
          Cada célula custa 0,01 ETH vezes o multiplicador da zona (de 1,0x a 3,0x). As zonas mais clicadas ficam mais
          caras.
        </li>
      </ul>
      <h3>Bandeiras</h3>
      <ul>
        <li>Três facções (Vermelha, Azul e Verde) disputam o território trocando a bandeira dos lotes.</li>
        <li>
          Qualquer um conquista a bandeira de um lote pagando 20% a mais que o preço atual dela. O detentor anterior
          recebe 90% desse novo preço; o resto vai para o tesouro.
        </li>
        <li>
          Hegemonia: com pelo menos 40 células ocupadas, a facção com mais da metade delas paga +50% no mint e na
          conquista. O imposto vai todo para o tesouro.
        </li>
      </ul>
      <h3>NFT e mercado</h3>
      <ul>
        <li>Conquistar não toma o NFT: a imagem e o link continuam do dono.</li>
        <li>O dono pode vender o NFT. Na venda, ele recebe 95% e o tesouro 5%. A bandeira não muda.</li>
        <li>Tudo o que você recebe fica em saldo a sacar, em Minha conta.</li>
      </ul>
    </section>
  );
}
