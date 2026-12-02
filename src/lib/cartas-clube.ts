export const baralho=[
 {tipo:"Impressões",texto:"O que mais mudou sua percepção da história ao longo da leitura?"},
 {tipo:"Personagens",texto:"Qual personagem você gostaria de entrevistar? O que perguntaria?"},
 {tipo:"Impressões",texto:"Que cena ficou na sua memória e por quê?"},
 {tipo:"Escrita",texto:"O título do livro ganhou outro significado depois da leitura?"},
 {tipo:"Personagens",texto:"Que escolha de um personagem você faria de outro jeito?"},
 {tipo:"Temas",texto:"Qual tema do livro merece uma conversa mais longa?"},
 {tipo:"Escrita",texto:"O que a escrita da autora ou do autor fez você sentir?"},
 {tipo:"Conexões",texto:"Que outro livro você colocaria em diálogo com este?"},
 {tipo:"Personagens",texto:"Se você pudesse escrever uma carta para um personagem, o que diria?"},
 {tipo:"Escrita",texto:"Qual trecho você escolheria para apresentar a obra a alguém?"},
 {tipo:"Conexões",texto:"Em que momento essa história encontrou algo da sua vida?"},
 {tipo:"Temas",texto:"Qual questão levantada pelo livro permaneceu sem resposta?"},
 {tipo:"Escrita",texto:"Como o ponto de vista influencia o que sabemos sobre a história?"},
 {tipo:"Impressões",texto:"O que você esperava encontrar antes de começar a leitura?"},
 {tipo:"Temas",texto:"Que ideia do livro você gostaria de discutir com alguém que discordasse?"},
 {tipo:"Conexões",texto:"Para quem você indicaria esta leitura, e por quê?"}
] as const;
export function sortearCarta(usadas:number[],aleatorio=Math.random()){
 const disponiveis=baralho.map((_,i)=>i).filter(i=>!usadas.includes(i));
 if(!disponiveis.length)return null;
 return disponiveis[Math.min(disponiveis.length-1,Math.max(0,Math.floor(aleatorio*disponiveis.length)))];
}
