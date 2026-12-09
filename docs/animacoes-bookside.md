# Celebrações do Bookside

O componente `MascoteCelebracao` usa as seis ilustrações aprovadas, exportadas da prancha para `public/celebracoes/*.webp`. As artes são estáticas e recebem movimentos de entrada específicos e estrelas da marca via CSS; o mascote do foco não foi alterado. Sem novas dependências, áudio ou tabelas.

| Momento | Gatilho | Apresentação |
|---|---|---|
| inicio | entrada em lendo, exceto retomada de pausado | aviso dispensável |
| progresso | avanço na mesma unidade registrada (página, capítulo, tempo, percentual) | aviso com barra se total conhecido |
| livro | conclusão ou releitura pelo mecanismo vigente | diálogo de leitura |
| desafio | conclusão reconhecida pelo fluxo de desafios | diálogo |
| sequencia | novo nível do selo de dias seguidos | tela de conquista |
| meta | meta anual atingida / selo de meta | diálogo / tela de conquista |

A entrada dura cerca de 1 s e as estrelas desaparecem após a celebração; a ilustração permanece estática. Os avisos compactos expiram em 4,5 s. Movimento reduzido mostra somente a pose final. Sincronização e importação não devem gerar avisos de andamento. Mantemos as regras de conclusão, selos e compartilhamento existentes.

Uso: `<MascoteCelebracao momento="sequencia" />` (ou `compacto` para uma microcelebração). O mecanismo global de eventos é `src/lib/celebrar.ts`.
