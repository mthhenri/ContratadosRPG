/* Este arquivo é gerado por backend/tools/gerar-openapi-contratos.ts. */
/* Não edite manualmente: os DTOs públicos em shared/src/dtos são a fonte de verdade. */

export const schemasContratosPublicos = {
    "CalendarioAnexoPaginaVisibilidadeDto": {
        "type": "object",
        "properties": {
            "publico": {
                "type": "boolean"
            },
            "oculto": {
                "type": "boolean"
            }
        },
        "required": [
            "publico",
            "oculto"
        ],
        "additionalProperties": false,
        "description": "Onde os anexos de uma página aparecem: `publico` (preso a um dia ou a acontecimento visível) e/ou\n`oculto` (preso a acontecimento oculto, que só o mestre vê). Sem nenhum, ninguém precisa ser avisado."
    },
    "CalendarioMembroRecuperarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId"
        ],
        "additionalProperties": false,
        "description": "De qual campanha é o membro que está pedindo."
    },
    "CalendarioJanelaValidarDto": {
        "type": "object",
        "properties": {
            "inicioData": {
                "type": "string"
            },
            "fimData": {
                "type": "string"
            }
        },
        "required": [
            "inicioData",
            "fimData"
        ],
        "additionalProperties": false,
        "description": "O período que a tela pede para ler."
    },
    "CalendarioEventoAutorValidarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "usuarioAutorId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId",
            "usuarioAutorId"
        ],
        "additionalProperties": false,
        "description": "Quem criou o acontecimento, para saber quem pode alterá-lo."
    },
    "CalendarioEventoTextoValidarDto": {
        "type": "object",
        "properties": {
            "titulo": {
                "type": "string"
            },
            "descricao": {
                "type": "string"
            },
            "inicioData": {
                "type": "string"
            },
            "fimData": {
                "type": "string"
            },
            "cor": {
                "type": "string"
            }
        },
        "required": [
            "titulo",
            "inicioData",
            "cor"
        ],
        "additionalProperties": false,
        "description": "Os textos, o período e a cor de um acontecimento, como vieram."
    },
    "CalendarioEventoTextoValidadoDto": {
        "type": "object",
        "properties": {
            "titulo": {
                "type": "string"
            },
            "descricao": {
                "type": "string"
            },
            "fimData": {
                "type": "string"
            },
            "cor": {
                "type": "string"
            }
        },
        "required": [
            "titulo",
            "descricao",
            "fimData",
            "cor"
        ],
        "additionalProperties": false,
        "description": "Os mesmos campos, já do jeito que se gravam."
    },
    "CalendarioAnexoValidarDto": {
        "type": "object",
        "properties": {
            "tipo": {
                "type": "string",
                "enum": [
                    "DOCUMENTO",
                    "PAGINA_CADERNO"
                ]
            },
            "eventoId": {
                "type": "number"
            },
            "anexoData": {
                "type": "string"
            },
            "documentoId": {
                "type": "number"
            },
            "paginaCadernoId": {
                "type": "number"
            }
        },
        "required": [
            "tipo",
            "eventoId",
            "anexoData",
            "documentoId",
            "paginaCadernoId"
        ],
        "additionalProperties": false,
        "description": "Onde e o que se quer anexar: um dia ou um acontecimento, um documento ou uma página."
    },
    "CalendarioAnexoDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "tipo": {
                "type": "string",
                "enum": [
                    "DOCUMENTO",
                    "PAGINA_CADERNO"
                ]
            },
            "eventoId": {
                "type": "number",
                "description": "Preso a um acontecimento, ou `null` quando preso ao dia."
            },
            "anexoData": {
                "type": "string",
                "description": "Dia (`AAAA-MM-DD`) a que está preso, ou `null` quando preso a um acontecimento."
            },
            "usuarioAutorId": {
                "type": "number"
            },
            "bloqueado": {
                "type": "boolean",
                "description": "`true` quando quem pede não pode abrir o alvo: título e id do alvo nunca saem."
            },
            "titulo": {
                "type": "string"
            },
            "documentoId": {
                "type": "number"
            },
            "paginaCadernoId": {
                "type": "number"
            },
            "paginaTipo": {
                "type": "string",
                "enum": [
                    "PRIVADA",
                    "ESQUADRAO"
                ],
                "description": "Só em `PAGINA_CADERNO`: esquadrão ou privada (o tipo não vaza o id nem o título)."
            },
            "autorNome": {
                "type": "string",
                "description": "Só na página privada alheia bloqueada: \"página pessoal de <nome>\"."
            },
            "removivel": {
                "type": "boolean",
                "description": "O usuário que pede pode remover (autor do anexo ou mestre)."
            }
        },
        "required": [
            "id",
            "tipo",
            "eventoId",
            "anexoData",
            "usuarioAutorId",
            "bloqueado",
            "titulo",
            "documentoId",
            "paginaCadernoId",
            "paginaTipo",
            "autorNome",
            "removivel"
        ],
        "additionalProperties": false,
        "description": "Um anexo já resolvido para quem pede. Sem permissão de abrir o alvo, vem `bloqueado` e sem título."
    },
    "CalendarioEventoDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "campanhaId": {
                "type": "number"
            },
            "usuarioAutorId": {
                "type": "number"
            },
            "titulo": {
                "type": "string"
            },
            "descricao": {
                "type": "string"
            },
            "inicioData": {
                "type": "string"
            },
            "fimData": {
                "type": "string",
                "description": "`null` = vale só o dia de início."
            },
            "cor": {
                "type": "string"
            },
            "oculto": {
                "type": "boolean",
                "description": "Oculto dos jogadores; só o mestre o recebe."
            },
            "editavel": {
                "type": "boolean",
                "description": "O usuário que pede pode editar e remover (autor ou mestre)."
            },
            "anexos": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/CalendarioAnexoDto"
                }
            }
        },
        "required": [
            "id",
            "campanhaId",
            "usuarioAutorId",
            "titulo",
            "descricao",
            "inicioData",
            "fimData",
            "cor",
            "oculto",
            "editavel",
            "anexos"
        ],
        "additionalProperties": false
    },
    "CalendarioRecuperarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "inicioData": {
                "type": "string"
            },
            "fimData": {
                "type": "string"
            }
        },
        "required": [
            "campanhaId",
            "inicioData",
            "fimData"
        ],
        "additionalProperties": false,
        "description": "Entrada da leitura do calendário numa janela (mês ou agenda); datas inclusivas."
    },
    "CalendarioRecuperadoDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "hojeData": {
                "type": "string",
                "description": "O \"hoje\" do jogo, ou `null` enquanto o mestre não o definiu."
            },
            "inicioData": {
                "type": "string"
            },
            "fimData": {
                "type": "string"
            },
            "eventos": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/CalendarioEventoDto"
                },
                "description": "Acontecimentos que tocam a janela."
            },
            "anexosDoDia": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/CalendarioAnexoDto"
                },
                "description": "Anexos presos a dias da janela."
            },
            "podeAlterarHoje": {
                "type": "boolean"
            },
            "podeCriar": {
                "type": "boolean"
            }
        },
        "required": [
            "campanhaId",
            "hojeData",
            "inicioData",
            "fimData",
            "eventos",
            "anexosDoDia",
            "podeAlterarHoje",
            "podeCriar"
        ],
        "additionalProperties": false,
        "description": "O calendário no recorte de quem pede."
    },
    "CalendarioHojeAlterarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "hojeData": {
                "type": "string",
                "description": "`null` limpa o \"hoje\"."
            }
        },
        "required": [
            "campanhaId",
            "hojeData"
        ],
        "additionalProperties": false
    },
    "CalendarioHojeAlteradoDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "hojeData": {
                "type": "string"
            }
        },
        "required": [
            "campanhaId",
            "hojeData"
        ],
        "additionalProperties": false
    },
    "CalendarioEventoCriarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "titulo": {
                "type": "string"
            },
            "descricao": {
                "type": "string"
            },
            "inicioData": {
                "type": "string"
            },
            "fimData": {
                "type": "string"
            },
            "cor": {
                "type": "string"
            },
            "oculto": {
                "type": "boolean",
                "description": "Só o mestre pode criar oculto."
            }
        },
        "required": [
            "campanhaId",
            "titulo",
            "inicioData",
            "cor",
            "oculto"
        ],
        "additionalProperties": false
    },
    "CalendarioEventoCriadoDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "campanhaId": {
                "type": "number"
            }
        },
        "required": [
            "id",
            "campanhaId"
        ],
        "additionalProperties": false
    },
    "CalendarioEventoAlterarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "titulo": {
                "type": "string"
            },
            "descricao": {
                "type": "string"
            },
            "inicioData": {
                "type": "string"
            },
            "fimData": {
                "type": "string"
            },
            "cor": {
                "type": "string"
            }
        },
        "required": [
            "id",
            "titulo",
            "inicioData",
            "cor"
        ],
        "additionalProperties": false
    },
    "CalendarioEventoAlteradoDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "campanhaId": {
                "type": "number"
            }
        },
        "required": [
            "id",
            "campanhaId"
        ],
        "additionalProperties": false
    },
    "CalendarioEventoOcultoAlterarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "oculto": {
                "type": "boolean"
            }
        },
        "required": [
            "id",
            "oculto"
        ],
        "additionalProperties": false
    },
    "CalendarioEventoOcultoAlteradoDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "campanhaId": {
                "type": "number"
            },
            "oculto": {
                "type": "boolean"
            }
        },
        "required": [
            "id",
            "campanhaId",
            "oculto"
        ],
        "additionalProperties": false
    },
    "CalendarioEventoExcluirDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false
    },
    "CalendarioAnexoCriarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "tipo": {
                "type": "string",
                "enum": [
                    "DOCUMENTO",
                    "PAGINA_CADERNO"
                ]
            },
            "eventoId": {
                "type": "number"
            },
            "anexoData": {
                "type": "string"
            },
            "documentoId": {
                "type": "number"
            },
            "paginaCadernoId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId",
            "tipo",
            "eventoId",
            "anexoData",
            "documentoId",
            "paginaCadernoId"
        ],
        "additionalProperties": false,
        "description": "Atrela um alvo a um dia (`anexoData`) ou a um acontecimento (`eventoId`) — exatamente um dos dois —\ne aponta para um documento ou uma página — exatamente um dos dois, coerente com `tipo`."
    },
    "CalendarioAnexoCriadoDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "campanhaId": {
                "type": "number"
            }
        },
        "required": [
            "id",
            "campanhaId"
        ],
        "additionalProperties": false
    },
    "CalendarioAnexoExcluirDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false
    },
    "CalendarioAlteradoDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId"
        ],
        "additionalProperties": false,
        "description": "Evento de tempo real `calendario:alterado`: invalidador SEM dados — só avisa que o calendário da\ncampanha mudou e cada cliente refaz o GET no próprio recorte."
    },
    "CampanhaCriarDto": {
        "type": "object",
        "properties": {
            "nome": {
                "type": "string"
            },
            "descricao": {
                "type": "string"
            }
        },
        "required": [
            "nome"
        ],
        "additionalProperties": false,
        "description": "Entrada de criação de campanha — o criador vira `MESTRE` (SYSTEM.SPEC §14)."
    },
    "CampanhaCriadaDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "nome": {
                "type": "string"
            },
            "descricao": {
                "type": "string"
            },
            "codigoConvite": {
                "type": "string"
            },
            "codigoConviteEspectador": {
                "type": "string"
            },
            "motor": {
                "type": "string",
                "enum": [
                    "V4",
                    "V5"
                ],
                "description": "Motor de regras (m12-06): `V4` = 4.1.4, `V5` = 5.0.0. Ausente equivale a `V4`."
            }
        },
        "required": [
            "id",
            "nome",
            "descricao",
            "codigoConvite",
            "codigoConviteEspectador"
        ],
        "additionalProperties": false,
        "description": "Saída de criação — a campanha criada, já com os dois convites gerados (`codigoConvite` para\n`JOGADOR`, `codigoConviteEspectador` para `ESPECTADOR` — m8-01)."
    },
    "CampanhaListarDto": {
        "type": "object",
        "properties": {
            "usuarioId": {
                "type": "number"
            }
        },
        "required": [
            "usuarioId"
        ],
        "additionalProperties": false,
        "description": "Entrada da listagem \"minhas campanhas\" — o `usuarioId` vem do JWT (`@ActiveUser().sub`),\ninjetado no DTO pela controller (nunca primitivo solto). A saída é sempre resumida\n(`CampanhaResumoDto`)."
    },
    "CampanhaResumoDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "nome": {
                "type": "string"
            },
            "descricao": {
                "type": "string"
            },
            "papel": {
                "type": "string",
                "enum": [
                    "MESTRE",
                    "JOGADOR",
                    "ESPECTADOR"
                ]
            },
            "totalMembros": {
                "type": "number",
                "description": "Quantidade de `campanha_membro` ativos na campanha."
            },
            "totalFichas": {
                "type": "number",
                "description": "Quantidade de fichas visíveis ao usuário atual nesta campanha (§14)."
            },
            "temFichaCritica": {
                "type": "boolean",
                "description": "`true` quando alguma ficha visível está com Vida atual ≤ 0."
            },
            "fichaCriticaNome": {
                "type": "string",
                "description": "Nome da primeira ficha crítica visível (ordenada por nome) — `null` se nenhuma."
            },
            "minhaFichaResumo": {
                "type": "object",
                "additionalProperties": true,
                "description": "Resumo da própria ficha do jogador nesta campanha (primeira, se houver mais de uma) — só\npreenchido quando `papel === JOGADOR` e ele já tem ficha própria aqui. `null` para `MESTRE`\n(não tem \"sua ficha\" na campanha) e para o jogador que ainda não criou nenhuma."
            },
            "codigoConvite": {
                "type": "string",
                "description": "Código de convite de jogador — só preenchido quando `papel === MESTRE`; `null` senão."
            },
            "codigoConviteEspectador": {
                "type": "string",
                "description": "Código de convite de espectador (m8-01) — mesmo recorte de `codigoConvite`: só preenchido\nquando `papel === MESTRE`; `null` para `JOGADOR`/`ESPECTADOR`."
            },
            "alteradoEm": {
                "type": "string",
                "description": "`GREATEST` entre `campanha.updated_date` e a última ficha visível alterada (ISO)."
            },
            "motor": {
                "type": "string",
                "enum": [
                    "V4",
                    "V5"
                ],
                "description": "Motor de regras (m12-06): `V4` = 4.1.4, `V5` = 5.0.0. Ausente equivale a `V4`."
            }
        },
        "required": [
            "id",
            "nome",
            "descricao",
            "papel",
            "totalMembros",
            "totalFichas",
            "temFichaCritica",
            "fichaCriticaNome",
            "minhaFichaResumo",
            "codigoConvite",
            "codigoConviteEspectador",
            "alteradoEm"
        ],
        "additionalProperties": false,
        "description": "Item de listagem — a campanha de que o usuário é membro, com o `papel` dele nela\n(`MESTRE`/`JOGADOR`), enriquecido para o painel de controle (m2-18): estatísticas agregadas\ne o recorte de ficha crítica/própria respeitam a mesma regra de visibilidade §14 usada em\n`FichaRepository.listarVisiveisParaUsuario` (mestre vê todas as fichas da campanha; jogador só\nas próprias + as concedidas via `usuario_ficha_acesso`, concessão suspensa em ficha de jogador\noculta)."
    },
    "CampanhaRecuperarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Entrada de recuperação individual — o `id` vem do `@Param`, injetado no DTO pela\ncontroller (recuperação individual sempre `{ id }`, nunca primitivo)."
    },
    "CampanhaSalaSairDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Mensagem de infraestrutura para abandonar as salas de uma campanha no Socket.IO."
    },
    "CampanhaRecuperadaDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "nome": {
                "type": "string"
            },
            "descricao": {
                "type": "string"
            },
            "codigoConvite": {
                "type": "string"
            },
            "codigoConviteEspectador": {
                "type": "string"
            },
            "naBase": {
                "type": "boolean",
                "description": "Estado \"Na Base da Fundação\" (`true`) ou \"Em Missão\" (`false`) — gate do inventário de\nesquadrão (§ inventário). Só o Mestre altera (`alterarEstado`). Campanha existente nasce\n`na_base = null` no banco, tratado como `true` na leitura (`COALESCE`)."
            },
            "motor": {
                "type": "string",
                "enum": [
                    "V4",
                    "V5"
                ],
                "description": "Motor de regras (m12-06): `V4` = 4.1.4, `V5` = 5.0.0. Ausente equivale a `V4`."
            }
        },
        "required": [
            "id",
            "nome",
            "descricao",
            "codigoConvite",
            "codigoConviteEspectador",
            "naBase"
        ],
        "additionalProperties": false,
        "description": "Saída da recuperação individual — a campanha completa. `codigoConvite`/\n`codigoConviteEspectador` só vêm preenchidos para o `MESTRE` (`CampanhaService.recuperarCampanha`\ngateia por `ehMestre(papel)`); `null` para `JOGADOR` — mesmo recorte que `CampanhaResumoDto` já\naplica na listagem (`P-046`)."
    },
    "CampanhaAlterarDto": {
        "type": "object",
        "properties": {
            "nome": {
                "type": "string"
            },
            "descricao": {
                "type": "string"
            }
        },
        "required": [
            "nome"
        ],
        "additionalProperties": false,
        "description": "Entrada pública da alteração de campanha (nome/descrição) — só o mestre pode alterar."
    },
    "CampanhaAlteradaDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "nome": {
                "type": "string"
            },
            "descricao": {
                "type": "string"
            },
            "codigoConvite": {
                "type": "string"
            }
        },
        "required": [
            "id",
            "nome",
            "descricao",
            "codigoConvite"
        ],
        "additionalProperties": false,
        "description": "Saída da alteração — a campanha alterada."
    },
    "CampanhaExcluirDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Entrada da exclusão (soft delete) — só o mestre pode excluir."
    },
    "CampanhaEntrarDto": {
        "type": "object",
        "properties": {
            "codigoConvite": {
                "type": "string"
            }
        },
        "required": [
            "codigoConvite"
        ],
        "additionalProperties": false,
        "description": "Entrada de \"entrar na campanha\" — o usuário autenticado ingressa informando um `codigoConvite`.\nO `usuarioId` do ingressante vem do JWT (`@ActiveUser().sub`), nunca do corpo. **m8-02**: o\nmesmo campo aceita tanto o convite de `JOGADOR` quanto o de `ESPECTADOR` — o servidor resolve\nqual dos dois bateu e decide o papel a partir disso (SYSTEM.SPEC §14); o cliente nunca escolhe\no papel por corpo, query ou rota."
    },
    "CampanhaEntradaDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "nome": {
                "type": "string"
            },
            "descricao": {
                "type": "string"
            },
            "papel": {
                "type": "string",
                "enum": [
                    "MESTRE",
                    "JOGADOR",
                    "ESPECTADOR"
                ]
            }
        },
        "required": [
            "id",
            "nome",
            "descricao",
            "papel"
        ],
        "additionalProperties": false,
        "description": "Saída de \"entrar na campanha\" — a campanha em que o usuário ingressou e o `papel` obtido\n(`JOGADOR` ou `ESPECTADOR`, conforme o código informado — m8-02). Recorte enxuto, sem o\n`codigoConvite` (visível só na recuperação de membro)."
    },
    "CampanhaConviteRegenerarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Entrada da regeneração do convite (complemento `Convite` inteiro antes do verbo) — o `id`\nvem do `@Param`, injetado no DTO pela controller. Só o mestre pode regenerar (§14)."
    },
    "CampanhaConviteRegeneradoDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "codigoConvite": {
                "type": "string"
            }
        },
        "required": [
            "id",
            "codigoConvite"
        ],
        "additionalProperties": false,
        "description": "Saída da regeneração — o novo `codigoConvite`, que invalida o anterior."
    },
    "CampanhaConviteEspectadorRegenerarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Entrada da regeneração do convite de espectador (complemento `ConviteEspectador` inteiro\nantes do verbo, distinto de `CampanhaConviteRegenerarDto` que regenera o de `JOGADOR`) — o\n`id` vem do `@Param`, injetado no DTO pela controller. Só o mestre pode regenerar (§14)."
    },
    "CampanhaConviteEspectadorRegeneradoDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "codigoConviteEspectador": {
                "type": "string"
            }
        },
        "required": [
            "id",
            "codigoConviteEspectador"
        ],
        "additionalProperties": false,
        "description": "Saída da regeneração — o novo `codigoConviteEspectador`, que invalida o anterior."
    },
    "CampanhaMembroPapelAlterarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "usuarioId": {
                "type": "number"
            },
            "papel": {
                "type": "string",
                "enum": [
                    "JOGADOR",
                    "ESPECTADOR"
                ]
            }
        },
        "required": [
            "id",
            "usuarioId",
            "papel"
        ],
        "additionalProperties": false,
        "description": "Entrada da troca de papel de um membro entre `JOGADOR` e `ESPECTADOR` pelo mestre\n(complemento `MembroPapel` antes do verbo) — o `id` é o da campanha (`@Param`) e `usuarioId`\no membro alvo (`@Param`), ambos injetados pela controller; `papel` vem do corpo, restrito à\nunião `JOGADOR | ESPECTADOR` no próprio tipo — o cliente nunca pode promover a `MESTRE` por\neste contrato (isso é `CampanhaMestreTransferirDto`)."
    },
    "CampanhaMembroPapelAlteradoDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "usuarioId": {
                "type": "number"
            },
            "papel": {
                "type": "string",
                "enum": [
                    "JOGADOR",
                    "ESPECTADOR"
                ]
            }
        },
        "required": [
            "campanhaId",
            "usuarioId",
            "papel"
        ],
        "additionalProperties": false,
        "description": "Saída da troca de papel — confirmação do novo `papel` do membro na campanha."
    },
    "CampanhaMembrosListarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId"
        ],
        "additionalProperties": false,
        "description": "Entrada da listagem de membros de uma campanha (complemento coleção `Membros` no plural) —\no `campanhaId` vem do `@Param`, injetado no DTO pela controller. Visível aos membros da\ncampanha (permissão no service). A saída é sempre resumida (`CampanhaMembroResumoDto`)."
    },
    "CampanhaMembroFichaResumoDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "updatedDate": {
                "type": "string",
                "description": "Data da última alteração; define a ficha de identidade da presença no Caderno."
            },
            "nome": {
                "type": "string"
            },
            "classe": {
                "type": "string",
                "enum": [
                    "COMBATENTE",
                    "ESPECIALISTA",
                    "SUPORTE",
                    "EXPERIMENTO_BESTIAL",
                    "EXPERIMENTO_ARTIFICIAL",
                    "EXPERIMENTO_HIBRIDO",
                    "CIVIL"
                ]
            },
            "arquetipo": {
                "type": "string",
                "enum": [
                    "LUTADOR",
                    "MERCENARIO",
                    "VANGUARDA",
                    "ENGENHEIRO",
                    "ASSASSINO",
                    "ACADEMICO",
                    "PARAMEDICO",
                    "DIPLOMATA",
                    "COMANDANTE"
                ]
            },
            "imagemUrl": {
                "type": "string"
            },
            "cor": {
                "type": "string",
                "description": "Cor de identidade visual (m3-61) — tinge o avatar da carteirinha, igual ao Esquadrão do mestre."
            },
            "acessoCompleto": {
                "type": "boolean",
                "description": "`true` quando o requisitante enxerga a ficha completa (dono, mestre, ou concessão ativa)."
            },
            "morrendo": {
                "type": "boolean"
            },
            "machucado": {
                "type": "boolean"
            },
            "inconsciente": {
                "type": "boolean"
            }
        },
        "required": [
            "id",
            "updatedDate",
            "nome",
            "classe",
            "arquetipo",
            "imagemUrl",
            "cor",
            "acessoCompleto",
            "morrendo",
            "machucado",
            "inconsciente"
        ],
        "additionalProperties": false,
        "description": "Ficha de um membro, no recorte mínimo pra Equipe (m3-65): quando `acessoCompleto` é `false`,\né só a \"carteirinha\" — nome/classe/foto, sem vida/energia/etc. (esses continuam vindo, pra quem\ntem acesso completo, de `GET /ficha?campanhaId=`, que não muda). Fichas marcadas `oculta` por um\njogador que não seja o dono/mestre requisitante nem entram nesta lista — não tem carteirinha.\n\nAs três condições (I-031) vêm **mesmo sem `acessoCompleto`** — é o único recorte de estado que\natravessa a carteirinha, pra quem joga em equipe saber quem está Machucado/Morrendo/Inconsciente\nsem precisar de acesso à ficha inteira (`sistema-v4.1.3.md` \"Condições\"; combina com o Machucado\nautomático da I-032, `resolverMachucadoPelaVida`). Vida/Energia numéricas continuam de fora."
    },
    "CampanhaMembroResumoDto": {
        "type": "object",
        "properties": {
            "usuarioId": {
                "type": "number"
            },
            "nome": {
                "type": "string"
            },
            "papel": {
                "type": "string",
                "enum": [
                    "MESTRE",
                    "JOGADOR",
                    "ESPECTADOR"
                ]
            },
            "fichas": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/CampanhaMembroFichaResumoDto"
                }
            }
        },
        "required": [
            "usuarioId",
            "nome",
            "papel",
            "fichas"
        ],
        "additionalProperties": false,
        "description": "Item de listagem de membros — o usuário membro da campanha com o `papel` dele nela\n(`MESTRE`/`JOGADOR`, `codigo` traduzido de `tipo_campanha_membro_papel` no SQL) e as fichas\ndele visíveis ao requisitante (m3-65 — sempre todos os membros, ficha ou não)."
    },
    "CampanhaConviteRecuperarDto": {
        "type": "object",
        "properties": {
            "codigoConvite": {
                "type": "string"
            }
        },
        "required": [
            "codigoConvite"
        ],
        "additionalProperties": false,
        "description": "Entrada interna da consulta de campanha por código de convite — base do `entrarCampanha`.\n**m8-02**: o mesmo `codigoConvite` é comparado contra os dois códigos ativos da campanha\n(`codigo_convite` de `JOGADOR`, `codigo_convite_espectador` de `ESPECTADOR`) — o repositório\nresolve qual bateu e devolve o papel correspondente (`CampanhaConviteInternoRecuperadoDto`).\nSó service ↔ repository (o `codigoConvite` chega no `CampanhaEntrarDto` público)."
    },
    "CampanhaMembroRemoverDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "usuarioId": {
                "type": "number"
            }
        },
        "required": [
            "id",
            "usuarioId"
        ],
        "additionalProperties": false,
        "description": "Entrada da remoção de um membro pelo mestre (complemento `Membro` antes do verbo) — o `id`\né o da campanha (`@Param(':id')`) e o `usuarioId` é o membro a remover\n(`@Param(':usuarioId')`), ambos injetados no DTO pela controller. Só o mestre remove (§14);\no mestre não pode remover a si mesmo."
    },
    "CampanhaMembroRemovidoDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "usuarioId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId",
            "usuarioId"
        ],
        "additionalProperties": false,
        "description": "Saída da remoção — confirmação do membro removido da campanha."
    },
    "CampanhaMestreTransferirDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "novoMestreUsuarioId": {
                "type": "number"
            }
        },
        "required": [
            "id",
            "novoMestreUsuarioId"
        ],
        "additionalProperties": false,
        "description": "Entrada da transferência do papel de mestre (complemento `Mestre` antes do verbo) — o `id`\né o da campanha (`@Param`) e o `novoMestreUsuarioId` (corpo) é o jogador a ser promovido a\n`MESTRE`. O mestre atual é o usuário autenticado; a transferência é **atômica** (promove o\nalvo e rebaixa o atual a `JOGADOR`, mantendo exatamente um mestre — §14)."
    },
    "CampanhaMestreTransferidoDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "mestreAnteriorUsuarioId": {
                "type": "number"
            },
            "novoMestreUsuarioId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId",
            "mestreAnteriorUsuarioId",
            "novoMestreUsuarioId"
        ],
        "additionalProperties": false,
        "description": "Saída da transferência — confirmação de quem deixou e quem assumiu o papel de mestre."
    },
    "CampanhaMembroEntradaDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "usuarioId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId",
            "usuarioId"
        ],
        "additionalProperties": false,
        "description": "Payload do evento de tempo real `membro:entrou`, emitido na sala `campanha:<id>` pela\n`CampanhaService.entrarCampanha` após a mutação (SYSTEM.SPEC §9 — broadcast-only). Avisa os\nmembros já conectados de que um novo `usuarioId` ingressou na campanha. É a notificação para a\nsala (recorte `campanhaId` + `usuarioId`); o verbo vai no particípio (CONVENTIONS — saída), na\nmesma forma de `CampanhaEntradaDto` (a resposta REST devolvida ao próprio ingressante), da qual\neste DTO é distinto (o complemento `Membro` marca a notificação da sala)."
    },
    "CampanhaEstadoAlterarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "naBase": {
                "type": "boolean"
            }
        },
        "required": [
            "id",
            "naBase"
        ],
        "additionalProperties": false,
        "description": "Entrada da alteração de estado — o `id` vem do `@Param`, injetado no DTO pela controller. Só\no Mestre altera (gate `validarMestre`, único árbitro — proibição #28)."
    },
    "CampanhaEstadoAlteradaDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "naBase": {
                "type": "boolean"
            }
        },
        "required": [
            "id",
            "naBase"
        ],
        "additionalProperties": false,
        "description": "Saída da alteração de estado — também o payload do evento de tempo real `campanha:estado-alterado`."
    },
    "CampanhaInventarioItemDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "string"
            },
            "nome": {
                "type": "string"
            },
            "categoria": {
                "type": "string",
                "enum": [
                    "CORPO_A_CORPO",
                    "EXPLOSIVOS",
                    "ARMAS_DE_FOGO",
                    "MUNICOES",
                    "PROTECOES",
                    "EXOTICOS",
                    "ARMAZENAMENTO",
                    "OPERACIONAL",
                    "MEDICINAL",
                    "AMPLIFICADOR",
                    "FRAGMENTO_CONSTRUTOR",
                    "FRAGMENTO_POTENCIALIZADOR",
                    "SEM_CATEGORIA"
                ]
            },
            "custo": {
                "type": "number"
            },
            "peso": {
                "type": "number"
            },
            "quantidade": {
                "type": "number"
            },
            "descricao": {
                "type": "string"
            },
            "dano": {
                "type": "string"
            },
            "informacao": {
                "type": "string"
            },
            "resistencia": {
                "type": "string"
            },
            "bonus": {
                "type": "string"
            },
            "modificacoes": {
                "type": "array",
                "items": {
                    "type": "object",
                    "additionalProperties": true
                },
                "description": "Opcional para compatibilidade com itens persistidos antes do suporte a modificações."
            }
        },
        "required": [
            "id",
            "nome",
            "categoria",
            "custo",
            "peso",
            "quantidade"
        ],
        "additionalProperties": false,
        "description": "Item do inventário de esquadrão — só os campos **descritivos** do catálogo de compras\n(`ItemCatalogo`, `shared/regras/compras`), sem `equipado`/`containerId`: este inventário só\nguarda, não equipa nada. Modificações são preservadas para que um item transferido conserve\nseus efeitos ao retornar à ficha. `id` é um uuid gerado no `POST` — identificador estável para\nremover/ajustar/transferir o item."
    },
    "CampanhaInventarioDto": {
        "type": "object",
        "properties": {
            "itens": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/CampanhaInventarioItemDto"
                }
            }
        },
        "required": [
            "itens"
        ],
        "additionalProperties": false,
        "description": "Saída da listagem/mutação do inventário de esquadrão — a lista inteira e atual de itens."
    },
    "CampanhaInventarioRecuperarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId"
        ],
        "additionalProperties": false,
        "description": "Entrada da listagem — o `campanhaId` vem do `@Param`, injetado no DTO pela controller."
    },
    "CampanhaInventarioItemAdicionarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "nome": {
                "type": "string"
            },
            "categoria": {
                "type": "string",
                "enum": [
                    "CORPO_A_CORPO",
                    "EXPLOSIVOS",
                    "ARMAS_DE_FOGO",
                    "MUNICOES",
                    "PROTECOES",
                    "EXOTICOS",
                    "ARMAZENAMENTO",
                    "OPERACIONAL",
                    "MEDICINAL",
                    "AMPLIFICADOR",
                    "FRAGMENTO_CONSTRUTOR",
                    "FRAGMENTO_POTENCIALIZADOR",
                    "SEM_CATEGORIA"
                ]
            },
            "custo": {
                "type": "number"
            },
            "peso": {
                "type": "number"
            },
            "quantidade": {
                "type": "number"
            },
            "descricao": {
                "type": "string"
            },
            "dano": {
                "type": "string"
            },
            "informacao": {
                "type": "string"
            },
            "resistencia": {
                "type": "string"
            },
            "bonus": {
                "type": "string"
            },
            "modificacoes": {
                "type": "array",
                "items": {
                    "type": "object",
                    "additionalProperties": true
                }
            }
        },
        "required": [
            "campanhaId",
            "nome",
            "categoria",
            "custo",
            "peso",
            "quantidade"
        ],
        "additionalProperties": false,
        "description": "Entrada de adicionar item — o `campanhaId` vem do `@Param`; os demais campos vêm do corpo.\nQualquer membro pode adicionar (respeitando o gate Na Base/Em Missão do jogador)."
    },
    "CampanhaInventarioItemAlterarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "itemId": {
                "type": "string"
            },
            "nome": {
                "type": "string"
            },
            "custo": {
                "type": "number"
            },
            "peso": {
                "type": "number"
            },
            "descricao": {
                "type": "string"
            }
        },
        "required": [
            "campanhaId",
            "itemId",
            "nome",
            "custo",
            "peso"
        ],
        "additionalProperties": false,
        "description": "Entrada de alterar informações descritivas de um item existente — `campanhaId`/`itemId` vêm do\n`@Param`, os demais campos do corpo. Mesmo recorte do editor análogo na ficha\n(`FichaInventario.confirmarEdicaoItem`): só nome/custo/peso/descrição mudam; categoria, dano,\ninformação, resistência, bônus, quantidade e modificações permanecem intocados."
    },
    "CampanhaInventarioItemRemoverDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "itemId": {
                "type": "string"
            }
        },
        "required": [
            "campanhaId",
            "itemId"
        ],
        "additionalProperties": false,
        "description": "Entrada de remover item inteiro — `campanhaId`/`itemId` vêm do `@Param`."
    },
    "CampanhaInventarioItemQuantidadeAjustarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "itemId": {
                "type": "string"
            },
            "delta": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId",
            "itemId",
            "delta"
        ],
        "additionalProperties": false,
        "description": "Entrada de ajustar quantidade por delta (stepper +/-1, mesmo padrão de Vida/Energia da ficha)\n— `campanhaId`/`itemId` vêm do `@Param`, `delta` do corpo. Quantidade que chega a `<= 0` remove\no item."
    },
    "CampanhaInventarioAlteradoDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId"
        ],
        "additionalProperties": false,
        "description": "Payload do evento de tempo real `campanha:inventario-alterado` — o cliente refaz o GET."
    },
    "CampanhaIdentidadeSeguraDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "nome": {
                "type": "string"
            },
            "descricao": {
                "type": "string"
            },
            "naBase": {
                "type": "boolean"
            }
        },
        "required": [
            "id",
            "nome",
            "descricao",
            "naBase"
        ],
        "additionalProperties": false,
        "description": "Identidade segura de campanha (m8-02) — recorte sem código de convite nem membros, usado pelas\nduas projeções de leitura abaixo. `naBase` viaja porque é estado de jogo, não de gestão (o\nmesmo campo já é público em `CampanhaRecuperadaDto`)."
    },
    "CampanhaPainelEspectadorRecuperarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "pagina": {
                "type": "number"
            },
            "itensPorPagina": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId",
            "pagina",
            "itensPorPagina"
        ],
        "additionalProperties": false,
        "description": "Entrada da projeção do painel de espectador (complemento `PainelEspectador` antes do verbo) —\no `campanhaId` vem do `@Param`; `pagina`/`itensPorPagina` da `@Query` (mesmo padrão paginado de\n`RolagemHistoricoListarDto`)."
    },
    "CampanhaEncontroEspectadorRecuperarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId"
        ],
        "additionalProperties": false,
        "description": "O encontro ativo do painel do espectador, sem a paginação do painel."
    },
    "CampanhaPainelAcessoValidarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId"
        ],
        "additionalProperties": false,
        "description": "O que diz se a pessoa pode ver o painel do espectador desta campanha."
    },
    "CampanhaPainelEspectadorDto": {
        "type": "object",
        "properties": {
            "cenaAtiva": {
                "$ref": "#/components/schemas/CenaRecuperadaDto",
                "description": "Cena atual, inclusive sem iniciativa; nunca contém planejadas nem histórico."
            },
            "campanha": {
                "$ref": "#/components/schemas/CampanhaIdentidadeSeguraDto"
            },
            "rolagens": {
                "type": "object",
                "additionalProperties": true
            },
            "encontroAtivo": {
                "$ref": "#/components/schemas/EncontroRecuperadoDto",
                "description": "Encontro não-encerrado da campanha, redigido para quem não vê nenhuma ficha (m8-05) — `null`\nsem combate em andamento. Gatilha \"Ver Iniciativa\" no Painel do espectador; o mesmo payload\npara `ESPECTADOR` real e `MESTRE` em prévia (`EncontroService.recuperarEncontroAtivoParaEspectador`)."
            },
            "fichas": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/FichaResumoDto"
                },
                "description": "Painel de jogadores (m8-07, reversão parcial da decisão de produto #4 — ver a spec da task):\num cartão por agente (`JOGADOR`) não oculto da campanha, sem exceção — diferente de\n`CampanhaPreviaJogadorDto.fichas` (calculado com a identidade de um alvo específico), aqui não\nhá \"dono\" de referência, então o único corte é a ocultação da própria ficha (m3-65). Nunca\ninclui `CRIATURA`/NPC (`FichaService.listarFichasParaEspectador`)."
            },
            "membros": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/CampanhaMembroResumoDto"
                },
                "description": "Só para resolver o nome do dono de cada ficha acima por `usuarioId` (mesma forma de\n`CampanhaPreviaJogadorDto.membros`) — não alimenta gestão de membros nem controla visibilidade\nde ficha aqui (isso já é feito por `fichas`)."
            }
        },
        "required": [
            "campanha",
            "rolagens",
            "encontroAtivo",
            "fichas",
            "membros"
        ],
        "additionalProperties": false,
        "description": "Saída da projeção do painel de espectador (decisão de produto #5, `fichas`/`membros` estendidos\nna m8-07) — identidade segura + feed paginado de rolagens exclusivamente `PUBLICA` + o painel de\njogadores da campanha. Legível por `ESPECTADOR` e por `MESTRE` em modo de prévia (o payload é\nidêntico nos dois casos — privilégio de mestre nunca vaza aqui)."
    },
    "CampanhaAcessoAlteradoDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId"
        ],
        "additionalProperties": false,
        "description": "Invalida o recorte em todas as conexões do membro afetado, sem expor dados de gestão."
    },
    "CampanhaPreviaJogadorRecuperarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "usuarioAlvoId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId",
            "usuarioAlvoId"
        ],
        "additionalProperties": false,
        "description": "Entrada da prévia de jogador (complemento `PreviaJogador` antes do verbo) — `campanhaId` e\n`usuarioAlvoId` vêm do `@Param`. Só o mestre da campanha pode requisitar; o alvo precisa ser\n`JOGADOR` ativo (a service valida, nunca o cliente). Sem paginação: o feed traz a mesma quantidade\nque o feed normal de campanha sem pedido (`ROLAGEM_FEED_LIMITE_PADRAO`) — a mesma janela que o\nalvo veria na própria sessão."
    },
    "CampanhaPreviaJogadorDto": {
        "type": "object",
        "properties": {
            "campanha": {
                "$ref": "#/components/schemas/CampanhaIdentidadeSeguraDto"
            },
            "fichas": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/FichaResumoDto"
                }
            },
            "membros": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/CampanhaMembroResumoDto"
                }
            },
            "rolagens": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/RolagemResumoDto"
                }
            },
            "podeAcessarInventarioEsquadrao": {
                "type": "boolean"
            },
            "encontroAtivo": {
                "$ref": "#/components/schemas/EncontroRecuperadoDto",
                "description": "Encontro não-encerrado da campanha, redigido com a identidade do **alvo** (m8-05) — `null` sem\ncombate em andamento. Gatilha \"Ver Iniciativa\" na prévia; nunca o recorte do mestre que\nrequisita (`EncontroService.recuperarEncontroAtivoParaAlvo`)."
            }
        },
        "required": [
            "campanha",
            "fichas",
            "membros",
            "rolagens",
            "podeAcessarInventarioEsquadrao",
            "encontroAtivo"
        ],
        "additionalProperties": false,
        "description": "Saída da prévia de jogador (decisão de produto #6) — fichas visíveis, feed e capacidade de\nacessar o inventário de esquadrão calculados com a identidade do **alvo** (`usuarioAlvoId`),\nnunca do mestre que requisita. Somente leitura: não existe DTO de mutação para esta projeção.\n\n`membros` (m8-04) é a mesma forma de `CampanhaMembroResumoDto` que a visão normal de jogador\nconsome para montar a coluna \"Equipe\" — mas com `acessoCompleto`/visibilidade de ficha oculta\ncalculados como o **alvo** veria (reusa `CampanhaRepository.listarMembros` passando a\nidentidade do alvo, nunca a do mestre que requisita — mesmo racional de `fichas`). O grid\n\"Esquadrão\"/coluna \"Membros\" (visão de mestre) não faz parte desta projeção — só o que a visão\nde **jogador** usa."
    },
    "CampanhaPreviaJogadorFichaRecuperarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "usuarioAlvoId": {
                "type": "number"
            },
            "fichaId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId",
            "usuarioAlvoId",
            "fichaId"
        ],
        "additionalProperties": false,
        "description": "Entrada da ficha completa dentro da prévia de jogador (m8-04, complemento `PreviaJogadorFicha`\nantes do verbo) — `campanhaId`/`usuarioAlvoId`/`fichaId` vêm todos do `@Param`. `campanhaId` é\nchecado contra a campanha real da ficha (defesa em profundidade — a autorização de fato é toda\nde `FichaService.recuperarFichaParaAlvo`, que nunca recebe `campanhaId`: deriva a campanha da\nprópria ficha)."
    },
    "CampanhaMestrePreviaValidarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId"
        ],
        "additionalProperties": false,
        "description": "A prévia de uma campanha só abre para o mestre dela."
    },
    "CampanhaPapelConferirDto": {
        "type": "object",
        "properties": {
            "papel": {
                "type": "string",
                "enum": [
                    "MESTRE",
                    "JOGADOR",
                    "ESPECTADOR"
                ]
            }
        },
        "required": [
            "papel"
        ],
        "additionalProperties": false,
        "description": "O papel de um membro, para saber o que ele é na campanha."
    },
    "CampanhaMembrosAlvoListarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "usuarioAtivoId": {
                "type": "number"
            },
            "usuarioAtivoEhMestre": {
                "type": "boolean"
            },
            "motor": {
                "type": "string",
                "enum": [
                    "V4",
                    "V5"
                ]
            }
        },
        "required": [
            "campanhaId",
            "usuarioAtivoId",
            "usuarioAtivoEhMestre"
        ],
        "additionalProperties": false,
        "description": "Os membros como alguém os vê, numa campanha já conferida por quem chama."
    },
    "CampanhaMembroSalasRecalibrarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "usuarioId": {
                "type": "number"
            },
            "papel": {
                "type": "string",
                "enum": [
                    "MESTRE",
                    "JOGADOR",
                    "ESPECTADOR"
                ]
            }
        },
        "required": [
            "campanhaId",
            "usuarioId",
            "papel"
        ],
        "additionalProperties": false,
        "description": "As salas de um membro depois que o papel dele muda ou ele sai."
    },
    "CenaLinhaDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "campanhaId": {
                "type": "number"
            },
            "nome": {
                "type": "string"
            },
            "tipo": {
                "type": "string",
                "enum": [
                    "COMBATE",
                    "INVESTIGACAO",
                    "FURTIVA",
                    "PERSEGUICAO",
                    "RESISTENCIA"
                ]
            },
            "status": {
                "type": "string",
                "enum": [
                    "PLANEJADA",
                    "ATIVA",
                    "ENCERRADA"
                ]
            },
            "ordem": {
                "type": "number"
            },
            "encontroId": {
                "type": "number"
            },
            "motor": {
                "type": "string",
                "enum": [
                    "V4",
                    "V5"
                ],
                "description": "Motor de regras da campanha (m12-07). O repositório sempre preenche."
            }
        },
        "required": [
            "id",
            "campanhaId",
            "nome",
            "tipo",
            "status",
            "ordem",
            "encontroId"
        ],
        "additionalProperties": false,
        "description": "Linha crua de `cena`, com o `codigo` de tipo/status resolvido e o encontro dela, se houver."
    },
    "CenaDocumentoLinhaDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "cenaId": {
                "type": "number"
            },
            "documentoId": {
                "type": "number"
            },
            "ordem": {
                "type": "number"
            },
            "emFoco": {
                "type": "boolean"
            },
            "noPalco": {
                "type": "boolean",
                "description": "Já combinado com `documento.revelado` pelo repositório."
            },
            "imagemUrl": {
                "type": "string"
            },
            "titulo": {
                "type": "string"
            },
            "tipo": {
                "type": "string",
                "enum": [
                    "TEXTO",
                    "IMAGEM"
                ]
            },
            "revelado": {
                "type": "boolean"
            }
        },
        "required": [
            "id",
            "cenaId",
            "documentoId",
            "ordem",
            "emFoco",
            "noPalco",
            "imagemUrl",
            "titulo",
            "tipo",
            "revelado"
        ],
        "additionalProperties": false,
        "description": "Linha crua de `cena_documento`, já com os campos do documento resolvidos pelo `JOIN` (m7-25)."
    },
    "CenaCampanhaCriarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "nome": {
                "type": "string"
            },
            "tipo": {
                "type": "string",
                "enum": [
                    "COMBATE",
                    "INVESTIGACAO",
                    "FURTIVA",
                    "PERSEGUICAO",
                    "RESISTENCIA"
                ]
            },
            "ativarImediatamente": {
                "type": "boolean"
            }
        },
        "required": [
            "campanhaId",
            "nome",
            "tipo",
            "ativarImediatamente"
        ],
        "additionalProperties": false,
        "description": "Entrada da criação com a campanha da rota."
    },
    "CenaGravarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "nome": {
                "type": "string"
            },
            "tipo": {
                "type": "string",
                "enum": [
                    "COMBATE",
                    "INVESTIGACAO",
                    "FURTIVA",
                    "PERSEGUICAO",
                    "RESISTENCIA"
                ]
            },
            "ativarImediatamente": {
                "type": "boolean"
            },
            "motor": {
                "type": "string",
                "enum": [
                    "V4",
                    "V5"
                ]
            }
        },
        "required": [
            "campanhaId",
            "nome",
            "tipo",
            "ativarImediatamente"
        ],
        "additionalProperties": false,
        "description": "A criação já conferida, pronta para gravar; `motor` diz se o tipo tem iniciativa."
    },
    "CenaGravadaDto": {
        "type": "object",
        "properties": {
            "cenaCriada": {
                "$ref": "#/components/schemas/CenaLinhaDto"
            },
            "cenaEncerrada": {
                "$ref": "#/components/schemas/CenaLinhaDto"
            }
        },
        "required": [
            "cenaCriada",
            "cenaEncerrada"
        ],
        "additionalProperties": false,
        "description": "A cena criada e a que deixou de ser a ativa, se houve troca."
    },
    "CenaAberturaGravarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "campanhaId": {
                "type": "number"
            }
        },
        "required": [
            "id",
            "campanhaId"
        ],
        "additionalProperties": false,
        "description": "A abertura já conferida."
    },
    "CenaAberturaGravadaDto": {
        "type": "object",
        "properties": {
            "cenaAberta": {
                "$ref": "#/components/schemas/CenaLinhaDto"
            },
            "cenaEncerrada": {
                "$ref": "#/components/schemas/CenaLinhaDto"
            }
        },
        "required": [
            "cenaAberta",
            "cenaEncerrada"
        ],
        "additionalProperties": false,
        "description": "A cena aberta e a que deixou de ser a ativa."
    },
    "CenaEncerramentoGravarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "O encerramento já conferido."
    },
    "CenaTipoGravarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "tipo": {
                "type": "string",
                "enum": [
                    "COMBATE",
                    "INVESTIGACAO",
                    "FURTIVA",
                    "PERSEGUICAO",
                    "RESISTENCIA"
                ]
            }
        },
        "required": [
            "id",
            "tipo"
        ],
        "additionalProperties": false,
        "description": "A troca de tipo já conferida."
    },
    "CenaTipoGravadoDto": {
        "type": "object",
        "properties": {
            "cenaAlterada": {
                "$ref": "#/components/schemas/CenaLinhaDto"
            },
            "encontroEncerradoId": {
                "type": "number"
            }
        },
        "required": [
            "cenaAlterada",
            "encontroEncerradoId"
        ],
        "additionalProperties": false,
        "description": "A cena com o tipo novo e o encontro que a troca encerrou, se a mesa o via."
    },
    "CenaOrdemGravarDto": {
        "type": "object",
        "properties": {
            "ordem": {
                "type": "array",
                "items": {
                    "type": "number"
                }
            }
        },
        "required": [
            "ordem"
        ],
        "additionalProperties": false,
        "description": "A nova fila de planejadas, já conferida."
    },
    "CenaAlteracoesEmitirDto": {
        "type": "object",
        "properties": {
            "cenas": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/CenaLinhaDto"
                }
            }
        },
        "required": [
            "cenas"
        ],
        "additionalProperties": false,
        "description": "As cenas alteradas por uma gravação, para avisar a mesa."
    },
    "CenaIniciativaValidarDto": {
        "type": "object",
        "properties": {
            "tipo": {
                "type": "string",
                "enum": [
                    "COMBATE",
                    "INVESTIGACAO",
                    "FURTIVA",
                    "PERSEGUICAO",
                    "RESISTENCIA"
                ]
            },
            "motor": {
                "type": "string",
                "enum": [
                    "V4",
                    "V5"
                ]
            }
        },
        "required": [
            "tipo"
        ],
        "additionalProperties": false,
        "description": "O tipo e o motor de regras, para saber se há iniciativa."
    },
    "CenaListarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId"
        ],
        "additionalProperties": false,
        "description": "As cenas de uma campanha."
    },
    "CenaCampanhaListarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "incluirPlanejadas": {
                "type": "boolean"
            },
            "incluirEncerradas": {
                "type": "boolean"
            }
        },
        "required": [
            "campanhaId",
            "incluirPlanejadas",
            "incluirEncerradas"
        ],
        "additionalProperties": false,
        "description": "As cenas de uma campanha no recorte de um papel."
    },
    "CenaAtivaRecuperarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId"
        ],
        "additionalProperties": false,
        "description": "A cena em andamento da campanha."
    },
    "CenaOrdemMaiorRecuperarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId"
        ],
        "additionalProperties": false,
        "description": "A última posição usada na fila da campanha."
    },
    "CenaTravarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "A linha a travar até o fim da transação."
    },
    "CenaDocumentoMarcasLimparDto": {
        "type": "object",
        "properties": {
            "cenaId": {
                "type": "number"
            }
        },
        "required": [
            "cenaId"
        ],
        "additionalProperties": false,
        "description": "A cena cujo palco e foco são zerados."
    },
    "CenaDocumentoListarDto": {
        "type": "object",
        "properties": {
            "cenaId": {
                "type": "number"
            }
        },
        "required": [
            "cenaId"
        ],
        "additionalProperties": false,
        "description": "A coluna Documentos de uma cena, como quem pede a vê."
    },
    "CenaDocumentoColunaListarDto": {
        "type": "object",
        "properties": {
            "cenaId": {
                "type": "number"
            }
        },
        "required": [
            "cenaId"
        ],
        "additionalProperties": false,
        "description": "A coluna completa, só depois de ação do mestre."
    },
    "CenaDocumentoVinculoAnexarDto": {
        "type": "object",
        "properties": {
            "cenaId": {
                "type": "number"
            },
            "documentoId": {
                "type": "number"
            }
        },
        "required": [
            "cenaId",
            "documentoId"
        ],
        "additionalProperties": false,
        "description": "Anexar um documento à cena da rota."
    },
    "CenaDocumentoVinculoRecuperarDto": {
        "type": "object",
        "properties": {
            "cenaId": {
                "type": "number"
            },
            "documentoId": {
                "type": "number"
            }
        },
        "required": [
            "cenaId",
            "documentoId"
        ],
        "additionalProperties": false,
        "description": "O vínculo de um documento com uma cena."
    },
    "CenaDocumentoVinculoRemoverDto": {
        "type": "object",
        "properties": {
            "cenaId": {
                "type": "number"
            },
            "documentoId": {
                "type": "number"
            }
        },
        "required": [
            "cenaId",
            "documentoId"
        ],
        "additionalProperties": false,
        "description": "Tirar um documento da cena."
    },
    "CenaDocumentoVinculoFocarDto": {
        "type": "object",
        "properties": {
            "cenaId": {
                "type": "number"
            },
            "documentoId": {
                "type": "number"
            }
        },
        "required": [
            "cenaId",
            "documentoId"
        ],
        "additionalProperties": false,
        "description": "Abrir um documento no palco do mestre."
    },
    "CenaDocumentoVinculoApresentarDto": {
        "type": "object",
        "properties": {
            "cenaId": {
                "type": "number"
            },
            "documentoId": {
                "type": "number"
            }
        },
        "required": [
            "cenaId",
            "documentoId"
        ],
        "additionalProperties": false,
        "description": "Revelar e apresentar um documento."
    },
    "CenaDocumentoVinculoReordenarDto": {
        "type": "object",
        "properties": {
            "cenaId": {
                "type": "number"
            },
            "ordem": {
                "type": "array",
                "items": {
                    "type": "number"
                }
            }
        },
        "required": [
            "cenaId",
            "ordem"
        ],
        "additionalProperties": false,
        "description": "A nova ordem da coluna de uma cena."
    },
    "CenaDocumentoOrdemGravarDto": {
        "type": "object",
        "properties": {
            "ids": {
                "type": "array",
                "items": {
                    "type": "number"
                }
            }
        },
        "required": [
            "ids"
        ],
        "additionalProperties": false,
        "description": "A nova ordem, já em ids de vínculo."
    },
    "CenaDocumentoApresentacaoGravarDto": {
        "type": "object",
        "properties": {
            "cenaId": {
                "type": "number"
            },
            "id": {
                "type": "number"
            }
        },
        "required": [
            "cenaId",
            "id"
        ],
        "additionalProperties": false,
        "description": "O foco e o palco de um vínculo."
    },
    "CenaDocumentoRecuperarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Um vínculo pelo id."
    },
    "CenaDocumentoCenaListarDto": {
        "type": "object",
        "properties": {
            "cenaId": {
                "type": "number"
            },
            "apenasRevelados": {
                "type": "boolean"
            }
        },
        "required": [
            "cenaId",
            "apenasRevelados"
        ],
        "additionalProperties": false,
        "description": "A coluna de uma cena, com ou sem os ocultos."
    },
    "CenaDocumentoOrdemMaiorRecuperarDto": {
        "type": "object",
        "properties": {
            "cenaId": {
                "type": "number"
            }
        },
        "required": [
            "cenaId"
        ],
        "additionalProperties": false,
        "description": "A última posição usada na coluna."
    },
    "CenaDocumentoPalcoRecuperarDto": {
        "type": "object",
        "properties": {
            "cenaId": {
                "type": "number"
            }
        },
        "required": [
            "cenaId"
        ],
        "additionalProperties": false,
        "description": "O vínculo marcado no palco da cena."
    },
    "CenaDocumentoPalcoRecuperadoDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "O vínculo que está no palco."
    },
    "CenaDocumentoVinculoExcluirDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Exclusão lógica de um vínculo."
    },
    "CenaCriarDto": {
        "type": "object",
        "properties": {
            "nome": {
                "type": "string"
            },
            "tipo": {
                "type": "string",
                "enum": [
                    "COMBATE",
                    "INVESTIGACAO",
                    "FURTIVA",
                    "PERSEGUICAO",
                    "RESISTENCIA"
                ]
            },
            "ativarImediatamente": {
                "type": "boolean"
            }
        },
        "required": [
            "nome",
            "tipo",
            "ativarImediatamente"
        ],
        "additionalProperties": false,
        "description": "Entrada da criação da cena — o `campanhaId` vem da rota. `ativarImediatamente` cria a cena já\n`ATIVA` (encerrando a ativa atual da campanha); caso contrário nasce `PLANEJADA`."
    },
    "CenaCriadaDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "campanhaId": {
                "type": "number"
            },
            "nome": {
                "type": "string"
            },
            "tipo": {
                "type": "string",
                "enum": [
                    "COMBATE",
                    "INVESTIGACAO",
                    "FURTIVA",
                    "PERSEGUICAO",
                    "RESISTENCIA"
                ]
            },
            "status": {
                "type": "string",
                "enum": [
                    "PLANEJADA",
                    "ATIVA",
                    "ENCERRADA"
                ]
            }
        },
        "required": [
            "id",
            "campanhaId",
            "nome",
            "tipo",
            "status"
        ],
        "additionalProperties": false,
        "description": "Saída da criação — a cena recém-criada."
    },
    "CenaRecuperarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Entrada da recuperação individual da cena (recuperação individual sempre `{ id }`)."
    },
    "CenaAbrirDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Entrada de \"abrir\" (`PLANEJADA → ATIVA`) — o `id` vem da rota."
    },
    "CenaTipoAlterarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "tipo": {
                "type": "string",
                "enum": [
                    "COMBATE",
                    "INVESTIGACAO",
                    "FURTIVA",
                    "PERSEGUICAO",
                    "RESISTENCIA"
                ]
            }
        },
        "required": [
            "id",
            "tipo"
        ],
        "additionalProperties": false,
        "description": "Entrada da troca de tipo da cena (`cena-trocar-tipo`) — o `id` vem da rota. Só cena `PLANEJADA`\nou `ATIVA`. Sair de um tipo com iniciativa encerra o encontro corrente; entrar num tipo com\niniciativa abre um encontro novo em `MONTAGEM` (`cenaTemIniciativa`)."
    },
    "CenaEncerrarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Entrada de \"encerrar\" (`ATIVA → ENCERRADA`) — o `id` vem da rota."
    },
    "CenaReordenarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "ordem": {
                "type": "array",
                "items": {
                    "type": "number"
                }
            }
        },
        "required": [
            "campanhaId",
            "ordem"
        ],
        "additionalProperties": false,
        "description": "Entrada da reordenação das cenas `PLANEJADA` da campanha — o `campanhaId` vem da rota. `ordem`\nlista os ids de **todas** as cenas planejadas, na nova ordem (a primeira é a próxima a abrir)."
    },
    "CenaResumoDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "nome": {
                "type": "string"
            },
            "tipo": {
                "type": "string",
                "enum": [
                    "COMBATE",
                    "INVESTIGACAO",
                    "FURTIVA",
                    "PERSEGUICAO",
                    "RESISTENCIA"
                ]
            },
            "status": {
                "type": "string",
                "enum": [
                    "PLANEJADA",
                    "ATIVA",
                    "ENCERRADA"
                ]
            },
            "temEncontro": {
                "type": "boolean"
            }
        },
        "required": [
            "id",
            "nome",
            "tipo",
            "status",
            "temEncontro"
        ],
        "additionalProperties": false,
        "description": "Item de listagem das cenas de uma campanha. `temEncontro` diz se a cena tem a estrutura de\niniciativa (`encontro`) pendurada — o id do encontro só chega pelo estado completo."
    },
    "CenaRecuperadaDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "campanhaId": {
                "type": "number"
            },
            "nome": {
                "type": "string"
            },
            "tipo": {
                "type": "string",
                "enum": [
                    "COMBATE",
                    "INVESTIGACAO",
                    "FURTIVA",
                    "PERSEGUICAO",
                    "RESISTENCIA"
                ]
            },
            "status": {
                "type": "string",
                "enum": [
                    "PLANEJADA",
                    "ATIVA",
                    "ENCERRADA"
                ]
            },
            "encontro": {
                "$ref": "#/components/schemas/EncontroRecuperadoDto"
            }
        },
        "required": [
            "id",
            "campanhaId",
            "nome",
            "tipo",
            "status",
            "encontro"
        ],
        "additionalProperties": false,
        "description": "Estado completo da cena. `encontro` é o estado do encontro dela **já no recorte de quem pediu**\n(revelação m7-06) — `null` quando o tipo não tem iniciativa (`cenaTemIniciativa`)."
    },
    "CenaEspectadorAtivaRecuperarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId"
        ],
        "additionalProperties": false,
        "description": "Consulta interna da cena ativa no recorte comum do espectador e da prévia."
    },
    "CenaEspectadorDocumentosListarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "cenaId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId",
            "cenaId"
        ],
        "additionalProperties": false,
        "description": "Documentos vinculados à Investigação ativa da campanha, no recorte espectador."
    },
    "CenaEspectadorDocumentoRecuperarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "cenaId": {
                "type": "number"
            },
            "documentoId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId",
            "cenaId",
            "documentoId"
        ],
        "additionalProperties": false,
        "description": "Leitura de documento revelado vinculado à Investigação ativa."
    },
    "CenaAlteradaDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "cena": {
                "$ref": "#/components/schemas/CenaResumoDto"
            }
        },
        "required": [
            "campanhaId",
            "cena"
        ],
        "additionalProperties": false,
        "description": "Payload de broadcast (`cena:alterada`) — o resumo da cena após uma mutação já persistida,\nemitido pela service **depois** de salvar (§9, broadcast-only). Cena `PLANEJADA` só chega à sala\ndo mestre (trava anti-vazamento, m7-22); o estado do encontro segue pelo `encontro:alterado`."
    },
    "CenaDocumentoAnexarDto": {
        "type": "object",
        "properties": {
            "documentoId": {
                "type": "number"
            }
        },
        "required": [
            "documentoId"
        ],
        "additionalProperties": false,
        "description": "Entrada de \"anexar documento\" — o `cenaId` vem da rota."
    },
    "CenaDocumentoResumoDto": {
        "type": "object",
        "properties": {
            "documentoId": {
                "type": "number"
            },
            "titulo": {
                "type": "string"
            },
            "tipo": {
                "type": "string",
                "enum": [
                    "TEXTO",
                    "IMAGEM"
                ]
            },
            "revelado": {
                "type": "boolean"
            },
            "ordem": {
                "type": "number"
            },
            "emFoco": {
                "type": "boolean",
                "description": "Navegação do mestre; sempre `false` para jogador/espectador."
            },
            "noPalco": {
                "type": "boolean",
                "description": "Apresentado à mesa (palco compartilhado): só é `true` para documento revelado."
            },
            "imagemUrl": {
                "type": "string",
                "description": "URL da imagem do documento (miniatura); para jogador/espectador só de documento revelado."
            }
        },
        "required": [
            "documentoId",
            "titulo",
            "tipo",
            "revelado",
            "ordem",
            "emFoco",
            "noPalco",
            "imagemUrl"
        ],
        "additionalProperties": false,
        "description": "Item da coluna Documentos. Campos do documento embutidos direto (sem herança de DTO de negócio,\n§CONVENTIONS) — a coluna não busca o documento à parte para montar a lista."
    },
    "CenaDocumentoReordenarDto": {
        "type": "object",
        "properties": {
            "ordem": {
                "type": "array",
                "items": {
                    "type": "number"
                }
            }
        },
        "required": [
            "ordem"
        ],
        "additionalProperties": false,
        "description": "Entrada da reordenação — `ordem` lista os `documentoId` de todos os itens da cena, na nova ordem."
    },
    "CenaDocumentoRemoverDto": {
        "type": "object",
        "properties": {
            "documentoId": {
                "type": "number"
            }
        },
        "required": [
            "documentoId"
        ],
        "additionalProperties": false,
        "description": "Entrada de \"remover da cena\" — não afeta a biblioteca (M9), só o vínculo."
    },
    "CenaDocumentoFocarDto": {
        "type": "object",
        "properties": {
            "documentoId": {
                "type": "number"
            }
        },
        "required": [
            "documentoId"
        ],
        "additionalProperties": false,
        "description": "Entrada de \"focar no palco\" — só o mestre; não revela nem chega à mesa."
    },
    "CenaDocumentoFocoLimparDto": {
        "type": "object",
        "properties": {
            "cenaId": {
                "type": "number"
            }
        },
        "required": [
            "cenaId"
        ],
        "additionalProperties": false,
        "description": "Limpa a seleção do palco do mestre sem alterar os documentos da biblioteca."
    },
    "CenaDocumentoApresentarDto": {
        "type": "object",
        "properties": {
            "documentoId": {
                "type": "number"
            }
        },
        "required": [
            "documentoId"
        ],
        "additionalProperties": false,
        "description": "Entrada de \"apresentar\" — revela o documento (M9) e o marca em foco no palco."
    },
    "CenaDocumentoAlteradoDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "cenaId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId",
            "cenaId"
        ],
        "additionalProperties": false,
        "description": "Payload de broadcast (`cena:documento-alterado`) — dataless como `campanha:inventario-alterado`:\nsó avisa que a coluna Documentos desta cena mudou; quem recebe refaz o `GET` já no próprio\nrecorte (mestre vê tudo; jogador/espectador, só o revelado)."
    },
    "DocumentoPalcoLimparDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "O documento que sai do palco das cenas."
    },
    "DocumentoVinculoJogadoresLimparDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "documentoId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId",
            "documentoId"
        ],
        "additionalProperties": false,
        "description": "O documento ocultado, que sai das pastas dos jogadores."
    },
    "DocumentoVinculosLimparDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "documentoId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId",
            "documentoId"
        ],
        "additionalProperties": false,
        "description": "O documento excluído, que sai das pastas de todos."
    },
    "DocumentoVinculoJogadoresRemoverDto": {
        "type": "object",
        "properties": {
            "documentoId": {
                "type": "number"
            }
        },
        "required": [
            "documentoId"
        ],
        "additionalProperties": false,
        "description": "O vínculo a remover só na organização dos jogadores."
    },
    "DocumentoVinculoRecuperarDto": {
        "type": "object",
        "properties": {
            "documentoId": {
                "type": "number"
            },
            "organizacao": {
                "type": "string",
                "enum": [
                    "MESTRE",
                    "JOGADOR"
                ]
            }
        },
        "required": [
            "documentoId",
            "organizacao"
        ],
        "additionalProperties": false,
        "description": "O vínculo de um documento numa organização."
    },
    "DocumentoVinculoPosicaoGravarDto": {
        "type": "object",
        "properties": {
            "documentoId": {
                "type": "number"
            },
            "organizacao": {
                "type": "string",
                "enum": [
                    "MESTRE",
                    "JOGADOR"
                ]
            },
            "pastaId": {
                "type": "number"
            },
            "posicao": {
                "type": "number"
            }
        },
        "required": [
            "documentoId",
            "organizacao",
            "pastaId"
        ],
        "additionalProperties": false,
        "description": "O documento numa posição da pasta; sem `posicao`, vai para o fim."
    },
    "DocumentoPastaRecuperarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "A pasta de um id."
    },
    "DocumentoPastaOrganizacaoRecuperarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "campanhaId": {
                "type": "number"
            },
            "organizacao": {
                "type": "string",
                "enum": [
                    "MESTRE",
                    "JOGADOR"
                ]
            }
        },
        "required": [
            "id",
            "campanhaId",
            "organizacao"
        ],
        "additionalProperties": false,
        "description": "A pasta, desde que seja daquela campanha e organização."
    },
    "DocumentoPastaNivelRecuperarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "A pasta de que se quer o nível."
    },
    "DocumentoPastaAlturaRecuperarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "A pasta de que se quer a altura da subárvore."
    },
    "DocumentoPastaSubarvoreListarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "A pasta de que se quer a subárvore."
    },
    "DocumentoPastaDocumentosListarDto": {
        "type": "object",
        "properties": {
            "pastaId": {
                "type": "number"
            }
        },
        "required": [
            "pastaId"
        ],
        "additionalProperties": false,
        "description": "A pasta de que se quer os documentos."
    },
    "DocumentoPastaIrmasListarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "organizacao": {
                "type": "string",
                "enum": [
                    "MESTRE",
                    "JOGADOR"
                ]
            },
            "pastaMaeId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId",
            "organizacao",
            "pastaMaeId"
        ],
        "additionalProperties": false,
        "description": "As pastas de mesma mãe numa organização; `null` é a raiz."
    },
    "DocumentoPastaVinculosListarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "organizacao": {
                "type": "string",
                "enum": [
                    "MESTRE",
                    "JOGADOR"
                ]
            },
            "apenasRevelados": {
                "type": "boolean"
            }
        },
        "required": [
            "campanhaId",
            "organizacao",
            "apenasRevelados"
        ],
        "additionalProperties": false,
        "description": "Os vínculos de uma organização."
    },
    "DocumentoPastaPosicaoGravarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "campanhaId": {
                "type": "number"
            },
            "organizacao": {
                "type": "string",
                "enum": [
                    "MESTRE",
                    "JOGADOR"
                ]
            },
            "pastaMaeId": {
                "type": "number"
            },
            "posicao": {
                "type": "number"
            }
        },
        "required": [
            "id",
            "campanhaId",
            "organizacao",
            "pastaMaeId"
        ],
        "additionalProperties": false,
        "description": "A pasta numa posição entre as irmãs; sem `posicao`, vai para o fim."
    },
    "DocumentoLeitoresRecuperarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId"
        ],
        "additionalProperties": false,
        "description": "A campanha de que se quer o retrato de quem lê."
    },
    "DocumentoLeitoresEmitirDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "retratoAnterior": {
                "type": "string"
            }
        },
        "required": [
            "campanhaId",
            "retratoAnterior"
        ],
        "additionalProperties": false,
        "description": "O retrato de antes, para só emitir o que mudou."
    },
    "DocumentoPastaDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "nome": {
                "type": "string"
            },
            "pastaMaeId": {
                "type": "number",
                "description": "Pasta-mãe, ou `null` na raiz."
            },
            "ordem": {
                "type": "number",
                "description": "Posição entre as pastas irmãs."
            }
        },
        "required": [
            "id",
            "nome",
            "pastaMaeId",
            "ordem"
        ],
        "additionalProperties": false,
        "description": "Uma pasta da organização — value object de `DocumentoOrganizacaoRecuperadaDto`."
    },
    "DocumentoPastaVinculoDto": {
        "type": "object",
        "properties": {
            "documentoId": {
                "type": "number"
            },
            "pastaId": {
                "type": "number"
            },
            "ordem": {
                "type": "number",
                "description": "Posição entre os documentos da mesma pasta."
            }
        },
        "required": [
            "documentoId",
            "pastaId",
            "ordem"
        ],
        "additionalProperties": false,
        "description": "Em que pasta está um documento e em que posição — value object da organização."
    },
    "DocumentoOrganizacaoRecuperarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId"
        ],
        "additionalProperties": false,
        "description": "Entrada da organização do cargo do usuário na campanha — o `campanhaId` vem da rota."
    },
    "DocumentoOrganizacaoRecuperadaDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "organizacao": {
                "type": "string",
                "enum": [
                    "MESTRE",
                    "JOGADOR"
                ]
            },
            "editavel": {
                "type": "boolean"
            },
            "pastas": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/DocumentoPastaDto"
                }
            },
            "vinculos": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/DocumentoPastaVinculoDto"
                }
            }
        },
        "required": [
            "campanhaId",
            "organizacao",
            "editavel",
            "pastas",
            "vinculos"
        ],
        "additionalProperties": false,
        "description": "Organização em pastas que o usuário enxerga. Documento sem vínculo está na raiz. `editavel` é\n`false` para o espectador, que só navega."
    },
    "DocumentoPastaCriarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "nome": {
                "type": "string"
            },
            "pastaMaeId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId",
            "nome",
            "pastaMaeId"
        ],
        "additionalProperties": false,
        "description": "Entrada da criação de pasta — o `campanhaId` vem da rota. `pastaMaeId` `null` cria na raiz."
    },
    "DocumentoPastaCriadaDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "campanhaId": {
                "type": "number"
            },
            "nome": {
                "type": "string"
            },
            "pastaMaeId": {
                "type": "number"
            },
            "ordem": {
                "type": "number"
            }
        },
        "required": [
            "id",
            "campanhaId",
            "nome",
            "pastaMaeId",
            "ordem"
        ],
        "additionalProperties": false,
        "description": "Saída da criação de pasta."
    },
    "DocumentoPastaAlterarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "nome": {
                "type": "string"
            }
        },
        "required": [
            "id",
            "nome"
        ],
        "additionalProperties": false,
        "description": "Entrada de renomear a pasta — o `id` vem da rota."
    },
    "DocumentoPastaAlteradaDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "campanhaId": {
                "type": "number"
            },
            "nome": {
                "type": "string"
            },
            "pastaMaeId": {
                "type": "number"
            },
            "ordem": {
                "type": "number"
            }
        },
        "required": [
            "id",
            "campanhaId",
            "nome",
            "pastaMaeId",
            "ordem"
        ],
        "additionalProperties": false,
        "description": "Saída de renomear a pasta."
    },
    "DocumentoPastaMoverDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "pastaMaeId": {
                "type": "number"
            },
            "posicao": {
                "type": "number"
            }
        },
        "required": [
            "id",
            "pastaMaeId"
        ],
        "additionalProperties": false,
        "description": "Entrada de mover/reposicionar a pasta — o `id` vem da rota. `pastaMaeId` é o destino (`null` =\nraiz); `posicao` é o índice (0-based) entre as irmãs de destino, e omitida manda para o fim."
    },
    "DocumentoPastaMovidaDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "campanhaId": {
                "type": "number"
            },
            "nome": {
                "type": "string"
            },
            "pastaMaeId": {
                "type": "number"
            },
            "ordem": {
                "type": "number"
            }
        },
        "required": [
            "id",
            "campanhaId",
            "nome",
            "pastaMaeId",
            "ordem"
        ],
        "additionalProperties": false,
        "description": "Saída de mover a pasta."
    },
    "DocumentoPastaRemoverDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Entrada de excluir a pasta — o `id` vem da rota. Subpastas e documentos voltam à raiz da mesma\norganização; a exclusão nunca é bloqueada."
    },
    "DocumentoPastaVinculoAlterarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "pastaId": {
                "type": "number"
            },
            "posicao": {
                "type": "number"
            }
        },
        "required": [
            "id",
            "pastaId"
        ],
        "additionalProperties": false,
        "description": "Entrada de colocar um documento numa pasta — o `id` do documento vem da rota. `pastaId` `null`\ndevolve o documento à raiz; `posicao` é o índice (0-based) na pasta de destino, omitida = fim."
    },
    "DocumentoPastaVinculoAlteradoDto": {
        "type": "object",
        "properties": {
            "documentoId": {
                "type": "number"
            },
            "pastaId": {
                "type": "number"
            },
            "ordem": {
                "type": "number"
            }
        },
        "required": [
            "documentoId",
            "pastaId",
            "ordem"
        ],
        "additionalProperties": false,
        "description": "Saída de colocar um documento numa pasta."
    },
    "DocumentoOrganizacaoAlteradaDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "organizacao": {
                "type": "string",
                "enum": [
                    "MESTRE",
                    "JOGADOR"
                ]
            }
        },
        "required": [
            "campanhaId",
            "organizacao"
        ],
        "additionalProperties": false,
        "description": "Payload de `documento:organizacao-alterada`. Dataless: só avisa **que** a organização do cargo\nmudou — quem precisa dela a busca por REST. `organizacao` `MESTRE` só chega às sessões do mestre;\n`JOGADOR`, só a jogadores e espectadores."
    },
    "DocumentoCriarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "titulo": {
                "type": "string"
            },
            "tipo": {
                "type": "string",
                "enum": [
                    "TEXTO",
                    "IMAGEM"
                ]
            },
            "conteudoMarkdown": {
                "type": "string"
            }
        },
        "required": [
            "campanhaId",
            "titulo",
            "tipo"
        ],
        "additionalProperties": false,
        "description": "Entrada da criação. `conteudoMarkdown` só faz sentido para `TEXTO`; a imagem de um documento\n`IMAGEM` chega depois, por upload (`m9-02`). Todo documento nasce oculto."
    },
    "DocumentoCriadoDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "campanhaId": {
                "type": "number"
            },
            "titulo": {
                "type": "string"
            },
            "tipo": {
                "type": "string",
                "enum": [
                    "TEXTO",
                    "IMAGEM"
                ]
            },
            "conteudoMarkdown": {
                "type": "string"
            },
            "imagemUrl": {
                "type": "string"
            },
            "revelado": {
                "type": "boolean"
            },
            "ordem": {
                "type": "number"
            },
            "createdDate": {
                "type": "string"
            },
            "updatedDate": {
                "type": "string"
            }
        },
        "required": [
            "id",
            "campanhaId",
            "titulo",
            "tipo",
            "conteudoMarkdown",
            "imagemUrl",
            "revelado",
            "ordem",
            "createdDate",
            "updatedDate"
        ],
        "additionalProperties": false,
        "description": "Saída da criação — o documento recém-criado."
    },
    "DocumentoRecuperarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Entrada da recuperação individual de um documento."
    },
    "DocumentoRecuperadoDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "campanhaId": {
                "type": "number"
            },
            "titulo": {
                "type": "string"
            },
            "tipo": {
                "type": "string",
                "enum": [
                    "TEXTO",
                    "IMAGEM"
                ]
            },
            "conteudoMarkdown": {
                "type": "string"
            },
            "imagemUrl": {
                "type": "string"
            },
            "revelado": {
                "type": "boolean"
            },
            "ordem": {
                "type": "number"
            },
            "createdDate": {
                "type": "string"
            },
            "updatedDate": {
                "type": "string"
            }
        },
        "required": [
            "id",
            "campanhaId",
            "titulo",
            "tipo",
            "conteudoMarkdown",
            "imagemUrl",
            "revelado",
            "ordem",
            "createdDate",
            "updatedDate"
        ],
        "additionalProperties": false,
        "description": "Saída da recuperação individual — o documento completo, com o conteúdo para o leitor."
    },
    "DocumentoAlterarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "titulo": {
                "type": "string"
            },
            "conteudoMarkdown": {
                "type": "string"
            },
            "updatedDate": {
                "type": "string"
            }
        },
        "required": [
            "id",
            "titulo",
            "conteudoMarkdown",
            "updatedDate"
        ],
        "additionalProperties": false,
        "description": "Entrada da alteração com a versão otimista (`updatedDate`) que o cliente editou.\n`conteudoMarkdown` é `null` para `IMAGEM`; a imagem troca por upload próprio (`m9-02`)."
    },
    "DocumentoAlteradoDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "campanhaId": {
                "type": "number"
            },
            "titulo": {
                "type": "string"
            },
            "tipo": {
                "type": "string",
                "enum": [
                    "TEXTO",
                    "IMAGEM"
                ]
            },
            "conteudoMarkdown": {
                "type": "string"
            },
            "imagemUrl": {
                "type": "string"
            },
            "revelado": {
                "type": "boolean"
            },
            "ordem": {
                "type": "number"
            },
            "createdDate": {
                "type": "string"
            },
            "updatedDate": {
                "type": "string"
            }
        },
        "required": [
            "id",
            "campanhaId",
            "titulo",
            "tipo",
            "conteudoMarkdown",
            "imagemUrl",
            "revelado",
            "ordem",
            "createdDate",
            "updatedDate"
        ],
        "additionalProperties": false,
        "description": "Saída da alteração — o documento como ficou persistido."
    },
    "DocumentoRemoverDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Entrada da exclusão lógica de um documento."
    },
    "DocumentoResumoDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "campanhaId": {
                "type": "number"
            },
            "titulo": {
                "type": "string"
            },
            "tipo": {
                "type": "string",
                "enum": [
                    "TEXTO",
                    "IMAGEM"
                ]
            },
            "imagemUrl": {
                "type": "string"
            },
            "revelado": {
                "type": "boolean"
            },
            "ordem": {
                "type": "number"
            },
            "updatedDate": {
                "type": "string"
            }
        },
        "required": [
            "id",
            "campanhaId",
            "titulo",
            "tipo",
            "imagemUrl",
            "revelado",
            "ordem",
            "updatedDate"
        ],
        "additionalProperties": false,
        "description": "Item de listagem da biblioteca. Sem `conteudoMarkdown` (até 100 000 caracteres por item — o\nleitor recupera o documento inteiro); com `imagemUrl` porque a lista mostra a miniatura."
    },
    "DocumentoListarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId"
        ],
        "additionalProperties": false,
        "description": "Entrada da listagem da biblioteca de uma campanha — o `campanhaId` vem da rota."
    },
    "DocumentoRevelarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Entrada de \"revelar à mesa\" — o `id` vem da rota."
    },
    "DocumentoReveladoDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "revelado": {
                "type": "boolean"
            },
            "updatedDate": {
                "type": "string"
            }
        },
        "required": [
            "id",
            "revelado",
            "updatedDate"
        ],
        "additionalProperties": false,
        "description": "Saída de \"revelar à mesa\"."
    },
    "DocumentoOcultarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Entrada de \"ocultar da mesa\" — o `id` vem da rota."
    },
    "DocumentoOcultadoDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "revelado": {
                "type": "boolean"
            },
            "updatedDate": {
                "type": "string"
            }
        },
        "required": [
            "id",
            "revelado",
            "updatedDate"
        ],
        "additionalProperties": false,
        "description": "Saída de \"ocultar da mesa\"."
    },
    "DocumentoReordenarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "ordem": {
                "type": "array",
                "items": {
                    "type": "number"
                }
            }
        },
        "required": [
            "campanhaId",
            "ordem"
        ],
        "additionalProperties": false,
        "description": "Entrada da reordenação da biblioteca — o `campanhaId` vem da rota. `ordem` lista os ids de\n**todos** os documentos ativos da campanha, na nova ordem."
    },
    "DocumentoImagemAlterarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "arquivo": {
                "$ref": "#/components/schemas/FichaImagemArquivoDto"
            }
        },
        "required": [
            "id",
            "arquivo"
        ],
        "additionalProperties": false,
        "description": "Entrada da troca da imagem de um documento `IMAGEM` — o `id` vem da rota; `arquivo` é montado\npela controller a partir do `Express.Multer.File` (mesmo value object do avatar da ficha). MIME e\ntamanho são validados na service pelos limites de `documento.validators.ts`."
    },
    "DocumentoImagemAlteradaDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "imagemUrl": {
                "type": "string"
            },
            "updatedDate": {
                "type": "string"
            }
        },
        "required": [
            "id",
            "imagemUrl",
            "updatedDate"
        ],
        "additionalProperties": false,
        "description": "Saída da troca da imagem."
    },
    "DocumentoBibliotecaAlteradaDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "documentoId": {
                "type": "number"
            },
            "alteracao": {
                "type": "string",
                "enum": [
                    "CRIADO",
                    "ALTERADO",
                    "REVELADO",
                    "OCULTADO",
                    "REMOVIDO",
                    "REORDENADO"
                ]
            }
        },
        "required": [
            "campanhaId",
            "documentoId",
            "alteracao"
        ],
        "additionalProperties": false,
        "description": "Payload de `documento:alterado`. Só avisa **que** algo mudou (`documentoId` é `null` numa\nreordenação): sem título, conteúdo nem `imagemUrl` — quem precisa do dado o busca por REST, já\nrecortado pelo papel. O nome foge de `DocumentoAlteradoDto`, que é a saída do `PUT`."
    },
    "DocumentoBuscarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "termo": {
                "type": "string"
            },
            "pagina": {
                "type": "number"
            },
            "limite": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId",
            "termo"
        ],
        "additionalProperties": false,
        "description": "Consulta da busca textual na biblioteca (`m9-03`) — o `campanhaId` vem da rota. Tem endpoint\npróprio, fora da busca do caderno: o papel e o recorte são outros (o espectador busca o revelado).\nLimites de termo e página reusam os do caderno (`BUSCA_CAMPANHA_*`)."
    },
    "DocumentoBuscaResultadoDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "titulo": {
                "type": "string"
            },
            "tipo": {
                "type": "string",
                "enum": [
                    "TEXTO",
                    "IMAGEM"
                ]
            },
            "trecho": {
                "type": "string"
            },
            "revelado": {
                "type": "boolean"
            },
            "updatedDate": {
                "type": "string"
            },
            "relevancia": {
                "type": "number"
            }
        },
        "required": [
            "id",
            "titulo",
            "tipo",
            "trecho",
            "revelado",
            "updatedDate",
            "relevancia"
        ],
        "additionalProperties": false,
        "description": "Item da busca na biblioteca. `trecho` traz o termo entre `⟦ ⟧` (contrato do caderno).\n`revelado` deixa a tela do mestre distinguir o oculto sem outra consulta — para jogador e\nespectador é sempre `true`. A resposta é `PaginatedResult<DocumentoBuscaResultadoDto>`."
    },
    "DocumentoLeituraInformarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "documentoId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId",
            "documentoId"
        ],
        "additionalProperties": false,
        "description": "Entrada de `documento:leitura` (`m9-09`, cliente → servidor pelo WebSocket): o documento que este\nsocket está lendo agora na biblioteca da campanha, ou `null` quando não está lendo nenhum.\nPresença efêmera, sem persistência (como a do Caderno do Esquadrão) — por isso não é REST."
    },
    "DocumentoLeitorDto": {
        "type": "object",
        "properties": {
            "documentoId": {
                "type": "number"
            },
            "usuarioId": {
                "type": "number"
            },
            "papel": {
                "type": "string",
                "enum": [
                    "MESTRE",
                    "JOGADOR",
                    "ESPECTADOR"
                ]
            }
        },
        "required": [
            "documentoId",
            "usuarioId",
            "papel"
        ],
        "additionalProperties": false,
        "description": "Um leitor de um documento no retrato de presença — value object do `DocumentoLeitoresDto`."
    },
    "DocumentoLeitoresDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "leitores": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/DocumentoLeitorDto"
                }
            }
        },
        "required": [
            "campanhaId",
            "leitores"
        ],
        "additionalProperties": false,
        "description": "Payload de `documento:leitores` (`m9-09`), só para a sala do mestre: o **retrato completo** de\nquem está lendo cada documento da campanha, nunca um delta — o cliente substitui o que tem. Um\nusuário aparece uma vez por documento (várias abas no mesmo documento contam uma); o mestre\nnunca aparece."
    },
    "EncontroLinhaDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "campanhaId": {
                "type": "number"
            },
            "cenaId": {
                "type": "number"
            },
            "cenaStatus": {
                "type": "string",
                "enum": [
                    "PLANEJADA",
                    "ATIVA",
                    "ENCERRADA"
                ]
            },
            "nome": {
                "type": "string"
            },
            "status": {
                "type": "string",
                "enum": [
                    "MONTAGEM",
                    "ATIVO",
                    "ENCERRADO"
                ]
            },
            "rodadaAtual": {
                "type": "number"
            },
            "turnoIndice": {
                "type": "number"
            },
            "motor": {
                "type": "string",
                "enum": [
                    "V4",
                    "V5"
                ],
                "description": "Motor de regras da campanha (m12-07): rodada, ordem e condições. O repositório sempre preenche."
            }
        },
        "required": [
            "id",
            "campanhaId",
            "cenaId",
            "cenaStatus",
            "nome",
            "status",
            "rodadaAtual",
            "turnoIndice"
        ],
        "additionalProperties": false,
        "description": "Linha crua de `encontro`, como o repositório a devolve, com o status da **cena-mãe** (m7-22)\nresolvido pelo `JOIN` — é dele que depende a trava anti-vazamento de cena `PLANEJADA`."
    },
    "EncontroCombatenteLinhaDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "encontroId": {
                "type": "number"
            },
            "fichaId": {
                "type": "number"
            },
            "nomeAvulso": {
                "type": "string"
            },
            "iniciativa": {
                "type": "number"
            },
            "cadencia": {
                "type": "string",
                "enum": [
                    "SINGULAR",
                    "DUPLA",
                    "TRIPLICE",
                    "FRENETICA"
                ]
            },
            "turnosPorRodada": {
                "type": "number"
            },
            "ordem": {
                "type": "number"
            },
            "vidaMaximaAvulso": {
                "type": "number"
            },
            "vidaAtualAvulso": {
                "type": "number"
            },
            "condicoes": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/CondicaoCombatenteDto"
                }
            },
            "iniciativaFormulaCustom": {
                "type": "string",
                "description": "Expressão de dados que sobrescreve o cálculo padrão de Iniciativa deste combatente (m7-19)."
            },
            "fichaNome": {
                "type": "string"
            },
            "fichaCor": {
                "type": "string"
            },
            "fichaImagemUrl": {
                "type": "string"
            },
            "fichaImagemFoco": {
                "$ref": "#/components/schemas/FichaImagemFocoDto"
            },
            "tipoFicha": {
                "type": "string",
                "enum": [
                    "JOGADOR",
                    "CRIATURA",
                    "NPC"
                ]
            },
            "fichaMotor": {
                "type": "string",
                "enum": [
                    "V4",
                    "V5"
                ],
                "description": "Motor de regras da ficha (m12-07): recursos, defesas e resistências do combatente."
            },
            "fichaDados": {
                "oneOf": [
                    {
                        "$ref": "#/components/schemas/FichaJogadorDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/FichaCriaturaDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/FichaNpcDadosDto"
                    }
                ]
            },
            "fichaOculta": {
                "type": "boolean",
                "description": "Dado bruto pro recorte de identidade \"de carteirinha\" (m7-16) — se a ficha esconde a própria\nidentidade de quem não tem concessão (`ficha.oculta`, m3-65) e o nome de quem a possui. Nunca\nserializado ao cliente: `EncontroService` os usa para decidir o conjunto de fichas com\nidentidade visível antes de descartar as duas colunas."
            },
            "fichaDonoNome": {
                "type": "string"
            },
            "corAvulso": {
                "type": "string"
            },
            "imagemUrlAvulso": {
                "type": "string"
            },
            "dadosAvulso": {
                "$ref": "#/components/schemas/EncontroAvulsoDadosDto",
                "description": "Destreza, Sentidos e Nível de Ameaça do avulso da 5.0.0 (m15-05), sempre; vazio na 4.1.4."
            }
        },
        "required": [
            "id",
            "encontroId",
            "fichaId",
            "nomeAvulso",
            "iniciativa",
            "cadencia",
            "ordem",
            "vidaMaximaAvulso",
            "vidaAtualAvulso",
            "condicoes",
            "iniciativaFormulaCustom",
            "fichaNome",
            "fichaCor",
            "fichaImagemUrl",
            "fichaImagemFoco",
            "tipoFicha",
            "fichaDados",
            "fichaOculta",
            "fichaDonoNome",
            "corAvulso",
            "imagemUrlAvulso"
        ],
        "additionalProperties": false,
        "description": "Linha crua de `encontro_combatente` **já com a ficha resolvida** pelo `JOIN`. `fichaDados` é o\nJSONB da ficha — quem interpreta a forma (jogador × criatura) é a service, que conhece os dois\ncontratos. NPC ainda não tem contrato tipado (`m4-05`): cai no ramo genérico e usa só o que é\ncomum."
    },
    "EncontroCampanhaCriarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "nome": {
                "type": "string"
            }
        },
        "required": [
            "campanhaId",
            "nome"
        ],
        "additionalProperties": false,
        "description": "A rota de encontro antiga, com a campanha dela."
    },
    "EncontroExcluirDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Exclusão lógica da montagem que a mesa nunca viu."
    },
    "EncontroListarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId"
        ],
        "additionalProperties": false,
        "description": "Os encontros de uma campanha."
    },
    "EncontroCampanhaListarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "incluirCenaPlanejada": {
                "type": "boolean"
            },
            "incluirCenaEncerrada": {
                "type": "boolean"
            },
            "usuarioId": {
                "type": "number"
            },
            "omitirAgentesOcultosDeTerceiro": {
                "type": "boolean"
            }
        },
        "required": [
            "campanhaId",
            "incluirCenaPlanejada",
            "incluirCenaEncerrada",
            "usuarioId",
            "omitirAgentesOcultosDeTerceiro"
        ],
        "additionalProperties": false,
        "description": "Os encontros de uma campanha, no recorte do papel de quem pede."
    },
    "EncontroAlteracaoRecuperarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "O encontro segurado até o fim da transação."
    },
    "EncontroAbertoRecuperarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId"
        ],
        "additionalProperties": false,
        "description": "O encontro em andamento da cena ativa de uma campanha."
    },
    "EncontroAbertosListarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId"
        ],
        "additionalProperties": false,
        "description": "Os encontros ainda abertos de uma campanha."
    },
    "EncontroAbertoRedigirDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "fichaIdsVisiveis": {
                "type": "object",
                "additionalProperties": true
            }
        },
        "required": [
            "campanhaId",
            "fichaIdsVisiveis"
        ],
        "additionalProperties": false,
        "description": "O encontro em andamento, visto por quem enxerga só estas fichas."
    },
    "EncontroEspectadorRecuperarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId"
        ],
        "additionalProperties": false,
        "description": "O encontro em andamento, como o espectador o vê."
    },
    "EncontroAlvoRecuperarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "usuarioAlvoId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId",
            "usuarioAlvoId"
        ],
        "additionalProperties": false,
        "description": "O encontro em andamento, como um jogador o vê."
    },
    "EncontroFichaSincronizarDto": {
        "type": "object",
        "properties": {
            "fichaId": {
                "type": "number"
            },
            "campanhaId": {
                "type": "number"
            }
        },
        "required": [
            "fichaId",
            "campanhaId"
        ],
        "additionalProperties": false,
        "description": "A ficha que mudou fora do encontro."
    },
    "EncontroOrdemRefazerDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "O combate cuja ordem vai ser refeita."
    },
    "EncontroCombatentesListarDto": {
        "type": "object",
        "properties": {
            "encontroId": {
                "type": "number"
            }
        },
        "required": [
            "encontroId"
        ],
        "additionalProperties": false,
        "description": "Os combatentes de um encontro."
    },
    "EncontroEventosListarDto": {
        "type": "object",
        "properties": {
            "encontroId": {
                "type": "number"
            }
        },
        "required": [
            "encontroId"
        ],
        "additionalProperties": false,
        "description": "O log de um encontro."
    },
    "EncontroMaiorOrdemRecuperarDto": {
        "type": "object",
        "properties": {
            "encontroId": {
                "type": "number"
            }
        },
        "required": [
            "encontroId"
        ],
        "additionalProperties": false,
        "description": "A maior posição já usada num encontro."
    },
    "EncontroCombatentePosseConferirDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "usuarioId": {
                "type": "number"
            }
        },
        "required": [
            "id",
            "usuarioId"
        ],
        "additionalProperties": false,
        "description": "Se a ficha do combatente é daquele usuário."
    },
    "EncontroMontagemCombatenteAdicionarDto": {
        "type": "object",
        "properties": {
            "encontroId": {
                "type": "number"
            },
            "fichaId": {
                "type": "number"
            },
            "nomeAvulso": {
                "type": "string"
            },
            "vidaMaximaAvulso": {
                "type": "number"
            },
            "cadencia": {
                "type": "string",
                "enum": [
                    "SINGULAR",
                    "DUPLA",
                    "TRIPLICE",
                    "FRENETICA"
                ]
            },
            "turnosPorRodada": {
                "type": "number"
            },
            "corAvulso": {
                "type": "string"
            },
            "dadosAvulso": {
                "$ref": "#/components/schemas/EncontroAvulsoDadosDto"
            }
        },
        "required": [
            "encontroId",
            "fichaId",
            "nomeAvulso",
            "vidaMaximaAvulso",
            "cadencia"
        ],
        "additionalProperties": false,
        "description": "Um combatente novo, com o encontro em que entra."
    },
    "EncontroCombatenteDadosConferirDto": {
        "type": "object",
        "properties": {
            "dados": {
                "$ref": "#/components/schemas/EncontroAvulsoDadosDto"
            }
        },
        "additionalProperties": false,
        "description": "Os números de um avulso, ainda por conferir."
    },
    "EncontroIniciativasPreencherDto": {
        "type": "object",
        "properties": {
            "combatentes": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/EncontroCombatenteLinhaDto"
                }
            },
            "iniciativaPorCombatente": {
                "type": "object",
                "additionalProperties": true
            }
        },
        "required": [
            "combatentes",
            "iniciativaPorCombatente"
        ],
        "additionalProperties": false,
        "description": "Quem está no combate e o que foi rolado para cada um."
    },
    "EncontroEventoDoTurnoRegistrarDto": {
        "type": "object",
        "properties": {
            "encontro": {
                "$ref": "#/components/schemas/EncontroLinhaDto"
            },
            "combatenteId": {
                "type": "number"
            },
            "tipo": {
                "type": "string",
                "enum": [
                    "RODADA_INICIADA",
                    "DANO",
                    "CURA",
                    "ENERGIA",
                    "CONDICAO_APLICADA",
                    "CONDICAO_EXPIRADA",
                    "ESTADO_ALTERADO",
                    "COMBATENTE_ADICIONADO",
                    "COMBATENTE_REMOVIDO"
                ]
            },
            "texto": {
                "type": "string"
            }
        },
        "required": [
            "encontro",
            "combatenteId",
            "tipo",
            "texto"
        ],
        "additionalProperties": false,
        "description": "Uma entrada do log na posição corrente do encontro."
    },
    "EncontroAvancoValidarDto": {
        "type": "object",
        "properties": {
            "encontro": {
                "$ref": "#/components/schemas/EncontroLinhaDto"
            },
            "ordemRodada": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/OrdemTurnoDto"
                }
            }
        },
        "required": [
            "encontro",
            "ordemRodada"
        ],
        "additionalProperties": false,
        "description": "O combate e a ordem de quem quer passar a vez."
    },
    "EncontroTurnoAbrirDto": {
        "type": "object",
        "properties": {
            "encontro": {
                "$ref": "#/components/schemas/EncontroLinhaDto"
            },
            "indice": {
                "type": "number"
            }
        },
        "required": [
            "encontro",
            "indice"
        ],
        "additionalProperties": false,
        "description": "O turno a abrir; depois do último, começa a rodada seguinte."
    },
    "EncontroTempoPassarDto": {
        "type": "object",
        "properties": {
            "momento": {
                "type": "string",
                "enum": [
                    "COMECO",
                    "FIM"
                ]
            },
            "encontro": {
                "$ref": "#/components/schemas/EncontroLinhaDto"
            },
            "combatentes": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/EncontroCombatenteResumoDto"
                }
            }
        },
        "required": [
            "momento",
            "encontro",
            "combatentes"
        ],
        "additionalProperties": false,
        "description": "O começo ou o fim do turno de quem está na vez."
    },
    "EncontroCombatenteTempoPassarDto": {
        "type": "object",
        "properties": {
            "momento": {
                "type": "string",
                "enum": [
                    "COMECO",
                    "FIM"
                ]
            },
            "encontro": {
                "$ref": "#/components/schemas/EncontroLinhaDto"
            },
            "combatente": {
                "$ref": "#/components/schemas/EncontroCombatenteResumoDto"
            }
        },
        "required": [
            "momento",
            "encontro",
            "combatente"
        ],
        "additionalProperties": false,
        "description": "O começo ou o fim do turno de um combatente."
    },
    "OrdemTurnoDto": {
        "type": "object",
        "properties": {
            "combatenteId": {
                "type": "number"
            },
            "ocorrencia": {
                "type": "number"
            }
        },
        "required": [
            "combatenteId",
            "ocorrencia"
        ],
        "additionalProperties": false,
        "description": "Um slot da sequência de turnos de uma rodada. `ocorrencia` distingue os turnos múltiplos de um\nmesmo combatente com Cadência > Singular (1 = primeiro turno, 2 = segundo, …), já\n**intercalados** pela regra do guia — o turno extra cai no próximo slot disponível abaixo;\nsem espaço para intercalar, a sobra fica no fim da iniciativa (P-101-03;\n`docs/core/guia_de_mestre-v4.2.0.md` — \"Intercalação na Iniciativa\")."
    },
    "CondicaoCombatenteDto": {
        "type": "object",
        "properties": {
            "nome": {
                "type": "string"
            },
            "rodadasRestantes": {
                "type": "number"
            },
            "perdeTurno": {
                "type": "boolean"
            },
            "condicao": {
                "type": "string",
                "description": "Só na 5.0.0 (m15-05), em que a duração conta fins de turno do próprio combatente: o código da\ncondição do livro e, nas de dano, os acúmulos e as faces do dado de cada um."
            },
            "acumulos": {
                "type": "number"
            },
            "faces": {
                "type": "number"
            },
            "danoPendente": {
                "type": "boolean",
                "description": "Só na 5.0.0, no agente que está no turno: o dano dela neste turno ainda não entrou."
            },
            "rodadaDoDano": {
                "type": "number",
                "description": "Só na 5.0.0, no avulso: a última rodada em que o dano dela já entrou."
            },
            "rodadaContada": {
                "type": "number",
                "description": "Só na 5.0.0, no avulso: a última rodada em que o tempo dela já contou."
            }
        },
        "required": [
            "nome",
            "rodadasRestantes",
            "perdeTurno"
        ],
        "additionalProperties": false,
        "description": "Marcador de condição sobre um combatente, com duração em rodadas (mockup: `Sangramento ·\n2 rodadas`). `rodadasRestantes: null` = permanente até remoção manual; `perdeTurno` marca a\ncondição que **consome** o próximo turno do combatente (ex.: `Inconsciente`, `Insolação` —\n`sistema-v4.1.3.md`, \"Condições\").\n\nDistinto das três condições da ficha (`morrendo`/`machucado`/`inconsciente`, em\n`FichaEstadoDto`), que são **flags alternadas manualmente** por quem joga — o motor nunca as\nrecalcula a partir de `vidaAtual` (m3-10). O encontro as **lê** da ficha; não as grava aqui."
    },
    "EncontroAvulsoResistenciasDto": {
        "type": "object",
        "properties": {
            "dano": {
                "type": "number",
                "description": "A resistência a dano."
            },
            "tipos": {
                "type": "object",
                "additionalProperties": true,
                "description": "Por código do tipo de dano da 5.0.0. Abaixo de zero é Fraqueza."
            }
        },
        "required": [
            "dano",
            "tipos"
        ],
        "additionalProperties": false,
        "description": "As resistências de um avulso da 5.0.0 (m15-06)."
    },
    "EncontroAvulsoDadosDto": {
        "type": "object",
        "properties": {
            "destreza": {
                "type": "number"
            },
            "sentidos": {
                "type": "number"
            },
            "nivelAmeaca": {
                "type": "string",
                "enum": [
                    "NULA",
                    "BAIXA",
                    "MEDIA",
                    "ALTA",
                    "EXTREMA",
                    "CATASTROFICA",
                    "APOCALIPTICA"
                ]
            },
            "resistencias": {
                "$ref": "#/components/schemas/EncontroAvulsoResistenciasDto",
                "description": "Ausente quando ele não tem nenhuma."
            }
        },
        "required": [
            "destreza",
            "sentidos",
            "nivelAmeaca"
        ],
        "additionalProperties": false,
        "description": "O que o mestre informa de um avulso da 5.0.0 (m15-05), até as criaturas dela chegarem (M17):\nDestreza e Sentidos, para a Iniciativa, o Nível de Ameaça e as resistências. O jogador só recebe\no Nível de Ameaça; `null` é Desconhecido."
    },
    "EncontroEventoDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "tipo": {
                "type": "string",
                "enum": [
                    "RODADA_INICIADA",
                    "DANO",
                    "CURA",
                    "ENERGIA",
                    "CONDICAO_APLICADA",
                    "CONDICAO_EXPIRADA",
                    "ESTADO_ALTERADO",
                    "COMBATENTE_ADICIONADO",
                    "COMBATENTE_REMOVIDO"
                ]
            },
            "rodada": {
                "type": "number"
            },
            "turno": {
                "type": "number"
            },
            "texto": {
                "type": "string"
            },
            "combatenteId": {
                "type": "number"
            },
            "createdDate": {
                "type": "string"
            }
        },
        "required": [
            "id",
            "tipo",
            "rodada",
            "turno",
            "texto",
            "combatenteId",
            "createdDate"
        ],
        "additionalProperties": false,
        "description": "Uma entrada do log do encontro — a trilha legível exibida no painel \"Log da rodada\". `texto` já\nchega pronto para leitura (\"sofreu 11 de dano de V. Corvalho\"); `rodada`/`turno` posicionam a\nentrada (`R3`, `T3 · 2`). `combatenteId` é nulo para eventos da rodada inteira."
    },
    "EncontroCombatenteResumoDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "encontroId": {
                "type": "number"
            },
            "origem": {
                "type": "string",
                "enum": [
                    "FICHA",
                    "AVULSO"
                ]
            },
            "fichaId": {
                "type": "number"
            },
            "tipoFicha": {
                "type": "string",
                "enum": [
                    "JOGADOR",
                    "CRIATURA",
                    "NPC"
                ]
            },
            "nome": {
                "type": "string"
            },
            "iniciativa": {
                "type": "number"
            },
            "cadencia": {
                "type": "string",
                "enum": [
                    "SINGULAR",
                    "DUPLA",
                    "TRIPLICE",
                    "FRENETICA"
                ]
            },
            "turnosPorRodada": {
                "type": "number",
                "description": "Quantidade efetiva; em Cadência Frenética pode ser qualquer inteiro a partir de 4."
            },
            "ordem": {
                "type": "number"
            },
            "vidaAtual": {
                "type": "number"
            },
            "vidaMaxima": {
                "type": "number"
            },
            "energiaAtual": {
                "type": "number"
            },
            "energiaMaxima": {
                "type": "number"
            },
            "defesa": {
                "type": "number"
            },
            "esquiva": {
                "type": "number"
            },
            "bloqueio": {
                "type": "number"
            },
            "contraAtaque": {
                "type": "number"
            },
            "condicoes": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/CondicaoCombatenteDto"
                }
            },
            "morrendo": {
                "type": "boolean",
                "description": "As três condições da própria ficha (`FichaEstadoDto`), **lidas** e nunca gravadas pelo\nencontro: são alternadas à mão por quem joga (m3-10), não deduzidas de `vidaAtual`. Nulas\npara o combatente avulso, que não tem ficha."
            },
            "machucado": {
                "type": "boolean"
            },
            "inconsciente": {
                "type": "boolean"
            },
            "destreza": {
                "type": "number",
                "description": "Destreza efetiva — desempate da ordenação de iniciativa (`shared/regras/encontro`)."
            },
            "iniciativaBonus": {
                "type": "number",
                "description": "Bônus fixo de Iniciativa do combatente — hoje só a criatura o possui\n(`FichaCriaturaDadosDto.iniciativaBonus`, ≈ 10% do VD); agente e avulso saem `0`. Serve ao\natalho **Rolar tudo** do mestre, que o soma à rolagem de Destreza. O bônus de Iniciativa do\nagente **não** é um número fixo: são **dados extras** (amplificador `Atento` + Formação da\nOrigem) que só o documento completo da ficha resolve — por isso o jogador rola a própria\niniciativa pelo fluxo normal (decisão do milestone) e o `Rolar tudo` é fallback."
            },
            "dadoExtraIniciativa": {
                "type": "number",
                "description": "Dado extra de Iniciativa: amplificador `Atento` (`ajusteDadoIniciativaAmplificadores`) +\nFormação da Origem (`PERICIA_DADO_INICIATIVA`, `obterDadoExtraIniciativaFormacao`) — soma à\nquantidade de D6 do atalho **Rolar tudo** do mestre, ao lado da Destreza; mesma soma que\n`dadoExtraIniciativaDaFicha` já faz para o caminho do jogador. Só o agente pode ter\namplificador/Formação; criatura, NPC e avulso saem sempre `0`."
            },
            "rerolagensIniciativa": {
                "type": "number",
                "description": "Só no agente da 5.0.0: quantos dados da Iniciativa ele pode rolar de novo."
            },
            "dadosAvulso": {
                "$ref": "#/components/schemas/EncontroAvulsoDadosDto",
                "description": "Só na 5.0.0: o que o mestre informou do avulso. Quem não é mestre não o recebe."
            },
            "nivelAmeaca": {
                "type": "string",
                "enum": [
                    "NULA",
                    "BAIXA",
                    "MEDIA",
                    "ALTA",
                    "EXTREMA",
                    "CATASTROFICA",
                    "APOCALIPTICA"
                ],
                "description": "Só no avulso da 5.0.0, e para a mesa inteira: ela sabe o nome, a foto e o Nível de Ameaça de um\ninimigo. `null` é Desconhecido."
            },
            "iniciativaFormulaCustom": {
                "type": "string",
                "description": "Expressão de dados que **sobrescreve** o cálculo padrão de Iniciativa deste combatente **neste\nencontro** (m7-19) — cobre efeito temporário de cena, condição homebrew ou ajuste pontual sem\nprecisar de sequela/Formação permanente na ficha. `null` usa o cálculo padrão (Destreza em D6 +\n`dadoExtraIniciativa` + `iniciativaBonus`). Quando presente, tem prioridade **total** sobre esse\ncálculo — o mestre sobrescreve a fórmula inteira, não soma a ela. Mestre-only para editar;\nsujeita à mesma regra de `revelado` acima (zerada junto dos demais números)."
            },
            "corFicha": {
                "type": "string",
                "description": "Cor de identidade da ficha (m3-61); `null` cai no `--accent` de quem visualiza."
            },
            "imagemUrl": {
                "type": "string",
                "description": "Avatar e enquadramento da ficha. Para um agente (`tipoFicha: JOGADOR`) cuja ficha não está\n`oculta` (m3-65), sobrevive mesmo sem `revelado` — mesmo recorte de identidade que\n`CampanhaRepository.listarMembros` já usa fora do encontro (m7-16); `null` quando a ficha\nestá oculta ou é de uma criatura/NPC não revelado."
            },
            "imagemFoco": {
                "$ref": "#/components/schemas/FichaImagemFocoDto"
            },
            "donoNome": {
                "type": "string",
                "description": "Dono da ficha (`usuario.nome`) e classe/arquétipo — só presentes num agente (`JOGADOR`) e\nsujeitos à mesma regra de `imagemUrl` acima: sobrevivem sem `revelado` quando a ficha não está\noculta. `null` para criatura/NPC/avulso ou agente oculto/não revelado (m7-16). Nível fica de\nfora de propósito — a carteirinha identifica quem é o agente, não avalia sua força."
            },
            "classe": {
                "type": "string",
                "enum": [
                    "COMBATENTE",
                    "ESPECIALISTA",
                    "SUPORTE",
                    "EXPERIMENTO_BESTIAL",
                    "EXPERIMENTO_ARTIFICIAL",
                    "EXPERIMENTO_HIBRIDO",
                    "CIVIL"
                ]
            },
            "arquetipo": {
                "type": "string",
                "enum": [
                    "LUTADOR",
                    "MERCENARIO",
                    "VANGUARDA",
                    "ENGENHEIRO",
                    "ASSASSINO",
                    "ACADEMICO",
                    "PARAMEDICO",
                    "DIPLOMATA",
                    "COMANDANTE"
                ]
            },
            "resistencias": {
                "type": "object",
                "additionalProperties": true,
                "description": "Resistência a dano por tipo (m7-17), mesmo total que a ficha mostra na aba Combate — soma de\nbase manual + equipamento + Formação para o agente (`montarResistencias`), soma das linhas de\n`resistencias` para a criatura (`somarResistenciasCriaturaPorTipo`). Tipo ausente do mapa vale\n`0`. `null` para NPC (contrato ainda não tipado, m4-05) e avulso, que não têm ficha nenhuma —\né um número como os outros, sujeito à mesma regra de `revelado` acima."
            },
            "revelado": {
                "type": "boolean",
                "description": "`false` quando quem consulta **não** tem direito de ver os **números** deste combatente fora\ndo encontro (m7-06): a criatura que o mestre ainda não revelou (`usuario_ficha_acesso`), a\nficha de outro jogador sem concessão e o avulso, que não tem ficha para revelar. Nesse caso o\nbackend **já zera** vida, energia, defesas, condições e Destreza antes de responder — o resumo\nconserva a identidade mínima da ordem de turno (nome, iniciativa, Cadência) e, para um agente\nde ficha não oculta, também a identidade \"de carteirinha\" acima (avatar, dono, classe, nível)\n— só os números ficam atrás da concessão. O mestre recebe sempre `true`."
            }
        },
        "required": [
            "id",
            "encontroId",
            "origem",
            "fichaId",
            "tipoFicha",
            "nome",
            "iniciativa",
            "cadencia",
            "ordem",
            "vidaAtual",
            "vidaMaxima",
            "energiaAtual",
            "energiaMaxima",
            "defesa",
            "esquiva",
            "bloqueio",
            "contraAtaque",
            "condicoes",
            "morrendo",
            "machucado",
            "inconsciente",
            "destreza",
            "iniciativaBonus",
            "dadoExtraIniciativa",
            "iniciativaFormulaCustom",
            "corFicha",
            "imagemUrl",
            "imagemFoco",
            "donoNome",
            "classe",
            "arquetipo",
            "resistencias",
            "revelado"
        ],
        "additionalProperties": false,
        "description": "Item da lista de combatentes do encontro. Um combatente é **ou** uma ficha (`origem: FICHA`,\n`fichaId` preenchido) **ou** um avulso (`origem: AVULSO`, `fichaId: null`).\n\nVida/Energia: para `FICHA`, `vidaAtual`/`vidaMaxima`/`energiaAtual`/`energiaMaxima` são **lidos\nda ficha** (fonte única, nunca duplicados em `encontro_combatente`); para `AVULSO`, vêm das\ncolunas próprias e a Energia é nula. `iniciativa` é nula enquanto não for rolada/atribuída.\n\nDefesas: `esquiva`/`bloqueio`/`contraAtaque` só existem para agente e NPC. **Criatura não reage\na ataques** — `FichaCriaturaDadosDto` tem apenas `defesa`, então os três vêm nulos para\n`tipoFicha: CRIATURA` (a regra vence o mockup, §16 #27)."
    },
    "EncontroCombatenteAdicionarDto": {
        "type": "object",
        "properties": {
            "fichaId": {
                "type": "number"
            },
            "nomeAvulso": {
                "type": "string"
            },
            "vidaMaximaAvulso": {
                "type": "number"
            },
            "cadencia": {
                "type": "string",
                "enum": [
                    "SINGULAR",
                    "DUPLA",
                    "TRIPLICE",
                    "FRENETICA"
                ]
            },
            "turnosPorRodada": {
                "type": "number",
                "description": "Obrigatório e ≥ 4 quando o avulso usa Cadência Frenética; ignorado nas cadências fixas."
            },
            "corAvulso": {
                "type": "string",
                "description": "Obrigatória para avulso; nula/ignorada quando a origem é uma ficha."
            },
            "dadosAvulso": {
                "$ref": "#/components/schemas/EncontroAvulsoDadosDto",
                "description": "Só no avulso da 5.0.0."
            }
        },
        "required": [
            "fichaId",
            "nomeAvulso",
            "vidaMaximaAvulso",
            "cadencia"
        ],
        "additionalProperties": false,
        "description": "Entrada da adição de um combatente — o `encontroId` vem da rota (`@Param`, injetado no DTO pela\ncontroller). Para `FICHA`, basta `fichaId` (nome, vida, defesas e cadência são resolvidos da\nficha). Para `AVULSO`, o mestre informa `nomeAvulso`, `vidaMaximaAvulso` e a `cadencia`."
    },
    "EncontroCombatenteDadosAlterarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "dados": {
                "$ref": "#/components/schemas/EncontroAvulsoDadosDto"
            }
        },
        "required": [
            "id",
            "dados"
        ],
        "additionalProperties": false,
        "description": "Entrada da troca dos dados de um avulso da 5.0.0, como o Nível de Ameaça que a mesa descobriu."
    },
    "EncontroCombatenteIdentidadeAlterarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "cor": {
                "type": "string"
            }
        },
        "required": [
            "id",
            "cor"
        ],
        "additionalProperties": false,
        "description": "Entrada da troca da cor de identidade de um combatente avulso."
    },
    "EncontroCombatenteImagemAlterarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "arquivo": {
                "$ref": "#/components/schemas/FichaImagemArquivoDto"
            }
        },
        "required": [
            "id",
            "arquivo"
        ],
        "additionalProperties": false,
        "description": "Entrada multipart da troca de imagem de um combatente avulso."
    },
    "EncontroCombatenteImagemExcluirDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Entrada da remoção da imagem de um combatente avulso."
    },
    "EncontroCombatenteAdicionadoDto": {
        "type": "object",
        "properties": {
            "combatente": {
                "$ref": "#/components/schemas/EncontroCombatenteResumoDto"
            }
        },
        "required": [
            "combatente"
        ],
        "additionalProperties": false,
        "description": "Saída da adição — o combatente já resolvido, pronto para entrar na lista."
    },
    "EncontroCombatenteRemoverDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Entrada da remoção de um combatente do encontro (soft delete)."
    },
    "EncontroCombatenteIniciativaAtribuirDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "iniciativa": {
                "type": "number"
            }
        },
        "required": [
            "id",
            "iniciativa"
        ],
        "additionalProperties": false,
        "description": "Entrada da atribuição de iniciativa a um combatente — vale tanto para o **resultado da rolagem\ndo jogador** quanto para o **override manual do mestre**. O valor final já vem somado (rolagem +\nbônus): o cálculo é do motor de rolagem/ficha, não deste módulo."
    },
    "EncontroCombatenteIniciativaAtribuidaDto": {
        "type": "object",
        "properties": {
            "combatente": {
                "$ref": "#/components/schemas/EncontroCombatenteResumoDto"
            }
        },
        "required": [
            "combatente"
        ],
        "additionalProperties": false,
        "description": "Saída da atribuição de iniciativa."
    },
    "EncontroCombatenteIniciativaFormulaAlterarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "formula": {
                "type": "string"
            }
        },
        "required": [
            "id",
            "formula"
        ],
        "additionalProperties": false,
        "description": "Entrada da sobrescrita da expressão de dados de Iniciativa de um combatente (m7-19) —\nmestre-only. `formula: null` remove a customização e volta ao cálculo padrão do sistema."
    },
    "EncontroCombatenteCondicaoAtribuirDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "nome": {
                "type": "string"
            },
            "rodadasRestantes": {
                "type": "number"
            },
            "perdeTurno": {
                "type": "boolean"
            },
            "condicao": {
                "type": "string",
                "description": "Só na 5.0.0: os mesmos campos de `CondicaoCombatenteDto`."
            },
            "acumulos": {
                "type": "number"
            },
            "faces": {
                "type": "number"
            }
        },
        "required": [
            "id",
            "nome",
            "rodadasRestantes",
            "perdeTurno"
        ],
        "additionalProperties": false,
        "description": "Entrada da aplicação de uma condição a um combatente. `rodadasRestantes: null` = permanente."
    },
    "EncontroCombatenteCondicaoRemoverDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "nome": {
                "type": "string"
            }
        },
        "required": [
            "id",
            "nome"
        ],
        "additionalProperties": false,
        "description": "Entrada da remoção manual de uma condição (antes de expirar sozinha)."
    },
    "EncontroCriarDto": {
        "type": "object",
        "properties": {
            "nome": {
                "type": "string"
            }
        },
        "required": [
            "nome"
        ],
        "additionalProperties": false,
        "description": "Entrada da criação do encontro — o `campanhaId` vem da rota. Nasce em `MONTAGEM`, sem\ncombatentes. Só o **mestre** da campanha cria, e a campanha aceita no máximo **um** encontro\nnão-encerrado por vez."
    },
    "EncontroCriadoDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "campanhaId": {
                "type": "number"
            },
            "nome": {
                "type": "string"
            },
            "status": {
                "type": "string",
                "enum": [
                    "MONTAGEM",
                    "ATIVO",
                    "ENCERRADO"
                ]
            }
        },
        "required": [
            "id",
            "campanhaId",
            "nome",
            "status"
        ],
        "additionalProperties": false,
        "description": "Saída da criação — o encontro recém-criado, ainda vazio."
    },
    "EncontroRecuperarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Entrada da recuperação individual do encontro (recuperação individual sempre `{ id }`)."
    },
    "EncontroRecuperadoDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "campanhaId": {
                "type": "number"
            },
            "cenaId": {
                "type": "number"
            },
            "nome": {
                "type": "string"
            },
            "status": {
                "type": "string",
                "enum": [
                    "MONTAGEM",
                    "ATIVO",
                    "ENCERRADO"
                ]
            },
            "rodadaAtual": {
                "type": "number"
            },
            "turnoIndice": {
                "type": "number"
            },
            "combatentes": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/EncontroCombatenteResumoDto"
                }
            },
            "ordemRodada": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/OrdemTurnoDto"
                }
            },
            "eventos": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/EncontroEventoDto"
                }
            }
        },
        "required": [
            "id",
            "campanhaId",
            "cenaId",
            "nome",
            "status",
            "rodadaAtual",
            "turnoIndice",
            "combatentes",
            "ordemRodada",
            "eventos"
        ],
        "additionalProperties": false,
        "description": "Estado completo do encontro — o que a tela \"Iniciativa\" precisa para desenhar tudo: cabeçalho\n(`rodadaAtual`, `turnoIndice`), lista de combatentes, a `ordemRodada` já intercalada por\n`shared/regras/encontro` e o log. `turnoIndice` aponta para uma posição de `ordemRodada`.\n`cenaId` é a cena dona do encontro (m7-21: todo encontro vive dentro de uma cena)."
    },
    "EncontroAlteradoDto": {
        "type": "object",
        "properties": {
            "encontro": {
                "$ref": "#/components/schemas/EncontroRecuperadoDto"
            }
        },
        "required": [
            "encontro"
        ],
        "additionalProperties": false,
        "description": "Payload de broadcast (`encontro:alterado`) — o estado completo após uma mutação já persistida.\nEmitido pela service **depois** de salvar, na sala `campanha:<id>` (§9, broadcast-only): nenhuma\nescrita entra pelo gateway."
    },
    "EncontroResumoDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "campanhaId": {
                "type": "number"
            },
            "cenaId": {
                "type": "number"
            },
            "nome": {
                "type": "string"
            },
            "status": {
                "type": "string",
                "enum": [
                    "MONTAGEM",
                    "ATIVO",
                    "ENCERRADO"
                ]
            },
            "rodadaAtual": {
                "type": "number"
            },
            "quantidadeCombatentes": {
                "type": "number"
            },
            "createdDate": {
                "type": "string"
            }
        },
        "required": [
            "id",
            "campanhaId",
            "cenaId",
            "nome",
            "status",
            "rodadaAtual",
            "quantidadeCombatentes",
            "createdDate"
        ],
        "additionalProperties": false,
        "description": "Item de listagem dos encontros de uma campanha (corrente + histórico), com a cena dona."
    },
    "EncontroIniciarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Entrada do início do combate (`MONTAGEM` → `ATIVO`) — exige todos os combatentes com iniciativa\ndefinida. Calcula a ordem da rodada 1 e posiciona o turno no primeiro slot."
    },
    "EncontroEncerrarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Entrada do encerramento (`ATIVO` → `ENCERRADO`) — depois disso o encontro é imutável."
    },
    "EncontroTurnoAvancarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "turnoDe": {
                "$ref": "#/components/schemas/EncontroTurnoDto",
                "description": "De quem é o turno que está acabando, na tela de quem pediu (m15-05). Se o combate já passou\ndele, porque duas pessoas passaram a vez juntas, o pedido não avança de novo."
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Entrada do avanço de turno. Ao passar do último slot da rodada, a rodada **incrementa**, as\ncondições expiram e a ordem é recalculada a partir do estado atual."
    },
    "EncontroTurnoDto": {
        "type": "object",
        "properties": {
            "rodada": {
                "type": "number"
            },
            "combatenteId": {
                "type": "number"
            }
        },
        "required": [
            "rodada",
            "combatenteId"
        ],
        "additionalProperties": false,
        "description": "Um turno do combate: a rodada e quem age."
    },
    "EncontroEmpateOrdenarDto": {
        "type": "object",
        "properties": {
            "encontroId": {
                "type": "number"
            },
            "combatenteIds": {
                "type": "array",
                "items": {
                    "type": "number"
                }
            }
        },
        "required": [
            "encontroId",
            "combatenteIds"
        ],
        "additionalProperties": false,
        "description": "Entrada da ordem entre combatentes empatados (m15-05), que a regra da 5.0.0 deixa para a mesa. Os\nids chegam na ordem escolhida."
    },
    "EncontroTurnoVoltarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Entrada do retorno ao turno anterior — simétrico ao avanço; nunca antes do 1º turno da rodada 1."
    },
    "EncontroIniciativaPedidoDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Entrada do pedido de iniciativa do mestre — dispara o broadcast\n(`encontro:iniciativa-pedido`) chamando os jogadores a rolar a própria iniciativa pelo fluxo de\nrolagem já existente."
    },
    "EncontroCombatenteVidaAjustarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "delta": {
                "type": "number"
            },
            "origemTexto": {
                "type": "string"
            },
            "condicaoDoDano": {
                "type": "string",
                "description": "Só no avulso da 5.0.0: a condição que causou o dano, para não cobrar duas vezes na rodada."
            }
        },
        "required": [
            "id",
            "delta",
            "origemTexto"
        ],
        "additionalProperties": false,
        "description": "Entrada do ajuste de Vida de um combatente (m7-04) — os steppers `−`/`+` do cartão. `delta` é\nrelativo (negativo = dano, positivo = cura), porque é assim que a mesa opera: \"levou 11\".\n\nPara combatente **com ficha** o ajuste é aplicado na própria ficha pelo módulo dono\n(`FichaService`); só o avulso muda no encontro. `origemTexto` é o complemento opcional que o log\nexibe (\"de V. Corvalho\"). Zero só vale na 5.0.0, no dano de condição que a resistência segurou\ninteiro: ele conta como cobrado."
    },
    "EncontroCombatenteEnergiaAjustarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "delta": {
                "type": "number"
            },
            "origemTexto": {
                "type": "string"
            }
        },
        "required": [
            "id",
            "delta",
            "origemTexto"
        ],
        "additionalProperties": false,
        "description": "Entrada do ajuste de Energia de um combatente (m7-04). Só faz sentido para quem tem Energia —\nagente e NPC; criatura e avulso não têm, e o ajuste é recusado."
    },
    "EncontroIniciativaRolarDto": {
        "type": "object",
        "properties": {
            "encontroId": {
                "type": "number"
            },
            "iniciativaPorCombatente": {
                "type": "object",
                "additionalProperties": true
            }
        },
        "required": [
            "encontroId",
            "iniciativaPorCombatente"
        ],
        "additionalProperties": false,
        "description": "Entrada do atalho **Rolar tudo** do mestre — preenche de uma vez a iniciativa de todos os\ncombatentes que ainda não têm uma. O mapa é `combatenteId → iniciativa já somada`; quem já tem\niniciativa (o jogador que rolou a sua) é ignorado pelo backend, nunca sobrescrito."
    },
    "EncontroCombatenteRecuperarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "A recuperação individual de um combatente."
    },
    "FichaCriaturaExportadaDto": {
        "type": "object",
        "properties": {
            "formato": {
                "type": "string"
            },
            "versao": {
                "type": "number"
            },
            "tipo": {
                "type": "string"
            },
            "exportacaoData": {
                "type": "string",
                "description": "ISO 8601 do momento da exportação — informativo, ignorado na importação."
            },
            "nome": {
                "type": "string"
            },
            "cor": {
                "type": "string"
            },
            "dados": {
                "$ref": "#/components/schemas/FichaCriaturaDadosDto"
            },
            "motor": {
                "type": "string",
                "enum": [
                    "V4",
                    "V5"
                ],
                "description": "Motor de regras da ficha (m12-06). Ausente equivale a `V4`, como todo arquivo anterior."
            }
        },
        "required": [
            "formato",
            "versao",
            "tipo",
            "exportacaoData",
            "nome",
            "cor",
            "dados"
        ],
        "additionalProperties": false,
        "description": "Envelope do **arquivo JSON** de uma ficha (`ficha-json-exportar-importar-admin`): o que o acervo\ncopia/baixa e o que o modal de importar aceita de volta. Carrega só o conteúdo — `nome`, `cor` e o\ndocumento de jogo `dados` exatamente como a API devolve. Identidade e posse (`id`, dono, campanha,\nimagem, enquadramento, `oculta`) **não** viajam: a importação sempre cria uma ficha nova no acervo\nde quem importa, e o backend revalida `dados` contra `shared/regras` como em qualquer criação.\n\n`formato`/`versao` identificam o arquivo; uma mudança incompatível no envelope sobe a `versao`."
    },
    "FichaNpcExportadaDto": {
        "type": "object",
        "properties": {
            "formato": {
                "type": "string"
            },
            "versao": {
                "type": "number"
            },
            "tipo": {
                "type": "string"
            },
            "exportacaoData": {
                "type": "string"
            },
            "nome": {
                "type": "string"
            },
            "cor": {
                "type": "string"
            },
            "dados": {
                "$ref": "#/components/schemas/FichaNpcDadosDto"
            },
            "motor": {
                "type": "string",
                "enum": [
                    "V4",
                    "V5"
                ],
                "description": "Motor de regras da ficha (m12-06). Ausente equivale a `V4`, como todo arquivo anterior."
            }
        },
        "required": [
            "formato",
            "versao",
            "tipo",
            "exportacaoData",
            "nome",
            "cor",
            "dados"
        ],
        "additionalProperties": false,
        "description": "Mesmo envelope de {@link FichaCriaturaExportadaDto}, para NPC."
    },
    "FichaJogadorExportadaDto": {
        "type": "object",
        "properties": {
            "formato": {
                "type": "string"
            },
            "versao": {
                "type": "number"
            },
            "tipo": {
                "type": "string"
            },
            "exportacaoData": {
                "type": "string"
            },
            "nome": {
                "type": "string"
            },
            "cor": {
                "type": "string"
            },
            "dados": {
                "$ref": "#/components/schemas/FichaJogadorDadosDto"
            },
            "motor": {
                "type": "string",
                "enum": [
                    "V4",
                    "V5"
                ],
                "description": "Motor de regras da ficha (m12-06). Ausente equivale a `V4`, como todo arquivo anterior."
            }
        },
        "required": [
            "formato",
            "versao",
            "tipo",
            "exportacaoData",
            "nome",
            "cor",
            "dados"
        ],
        "additionalProperties": false,
        "description": "Mesmo envelope, para a ficha de Agente (`campanha-exportar-fichas-zip`). Sai só no ZIP da campanha e\nserve para análise: a importação ({@link FichaImportarDto}) não o aceita."
    },
    "FichaImportarDto": {
        "type": "object",
        "properties": {
            "ficha": {
                "oneOf": [
                    {
                        "$ref": "#/components/schemas/FichaCriaturaExportadaDto"
                    },
                    {
                        "$ref": "#/components/schemas/FichaNpcExportadaDto"
                    }
                ]
            }
        },
        "required": [
            "ficha"
        ],
        "additionalProperties": false,
        "description": "Entrada da importação administrativa (`POST /ficha/importar`, só `ADMIN`): o próprio arquivo\nexportado. A ficha nasce solta no acervo de quem importa e é validada **como edição** — regras do\njogo sim, distribuição de criação não —, para que uma ficha ajustada depois de criada volte igual."
    },
    "FichaImportadaDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "tipo": {
                "type": "string",
                "enum": [
                    "CRIATURA",
                    "NPC"
                ]
            }
        },
        "required": [
            "id",
            "tipo"
        ],
        "additionalProperties": false,
        "description": "Saída da importação — o `id` da ficha criada e o tipo, para a tela abrir a rota certa."
    },
    "FichaComboPassoDto": {
        "type": "object",
        "properties": {
            "nome": {
                "type": "string"
            },
            "rolagemNome": {
                "type": "string",
                "description": "Nome do `FichaRolagemDto` referenciado (`dados.rolagens`)."
            },
            "descricao": {
                "type": "string"
            }
        },
        "required": [
            "nome",
            "rolagemNome"
        ],
        "additionalProperties": false,
        "description": "Um passo do combo — referencia um preset de rolagem pelo nome."
    },
    "FichaComboDto": {
        "type": "object",
        "properties": {
            "nome": {
                "type": "string"
            },
            "passos": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/FichaComboPassoDto"
                }
            }
        },
        "required": [
            "nome",
            "passos"
        ],
        "additionalProperties": false,
        "description": "Um combo nomeado — sequência ordenada de passos."
    },
    "CriaturaAtributosDistribuicaoCalcularDto": {
        "type": "object",
        "properties": {
            "vd": {
                "type": "number"
            },
            "atributosFinal": {
                "$ref": "#/components/schemas/FichaAtributosDto"
            }
        },
        "required": [
            "vd",
            "atributosFinal"
        ],
        "additionalProperties": false,
        "description": "Distribuição inicial; não restringe os snapshots editáveis de uma ficha pronta."
    },
    "CriaturaAtributosRealocacaoValidarDto": {
        "type": "object",
        "properties": {
            "vd": {
                "type": "number"
            },
            "atributosFinal": {
                "$ref": "#/components/schemas/FichaAtributosDto"
            }
        },
        "required": [
            "vd",
            "atributosFinal"
        ],
        "additionalProperties": false
    },
    "CriaturaAtributosDistribuicaoDto": {
        "type": "object",
        "properties": {
            "base": {
                "type": "number"
            },
            "limite": {
                "type": "number"
            },
            "minimo": {
                "type": "number"
            },
            "pontosAjuste": {
                "type": "number"
            },
            "pontosRealocados": {
                "type": "number"
            },
            "limiteRealocacao": {
                "type": "number"
            },
            "gastos": {
                "type": "number"
            },
            "saldo": {
                "type": "number"
            },
            "violacoes": {
                "type": "array",
                "items": {
                    "type": "string"
                }
            }
        },
        "required": [
            "base",
            "limite",
            "minimo",
            "pontosAjuste",
            "pontosRealocados",
            "limiteRealocacao",
            "gastos",
            "saldo",
            "violacoes"
        ],
        "additionalProperties": false
    },
    "CriaturaAtributoDtCalcularDto": {
        "type": "object",
        "properties": {
            "atributo": {
                "type": "number"
            },
            "modificador": {
                "type": "string",
                "enum": [
                    "FORTE",
                    "MEDIO",
                    "FRACO",
                    "FRAGIL"
                ]
            },
            "vd": {
                "type": "number"
            }
        },
        "required": [
            "atributo",
            "modificador",
            "vd"
        ],
        "additionalProperties": false,
        "description": "Guia v4.2.0 > DTs de Atributos; modificador é resolvido pela tabela compartilhada."
    },
    "FichaCriaturaCriarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "nome": {
                "type": "string"
            },
            "cor": {
                "type": "string",
                "description": "Cor de identidade visual (m3-61) — mesmo campo/formato de `FichaCriarDto.cor`."
            },
            "dados": {
                "$ref": "#/components/schemas/FichaCriaturaDadosDto"
            }
        },
        "required": [
            "campanhaId",
            "nome",
            "dados"
        ],
        "additionalProperties": false,
        "description": "Entrada de criação — dentro de uma campanha, ou **solta** no acervo do mestre (m4-11:\n`campanhaId: null`). Sem `usuarioId`: o dono é **sempre** o mestre autenticado (§14 — \"criar\ncriatura/NPC\": mestre irrestrito, demais nunca; diferente de jogador, aqui não existe\ndelegação de dono). Solta, a criação exige que o autenticado seja mestre de **alguma**\ncampanha (`CampanhaRepository.contarCampanhasComoMestre`) — sem essa trava, qualquer usuário\ncomum poderia criar uma Ameaça sem nunca ter uma campanha para atribuí-la. Dentro de uma\ncampanha, a regra de sempre é mestre-daquela-campanha, intocada. `dados` é validado contra\n`shared/regras/criatura` (`validarFichaCriatura`) antes de persistir."
    },
    "FichaCriaturaCriadaDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "campanhaId": {
                "type": "number"
            },
            "usuarioId": {
                "type": "number"
            },
            "nome": {
                "type": "string"
            },
            "cor": {
                "type": "string"
            },
            "imagemUrl": {
                "type": "string",
                "description": "Sempre `null` na criação — mesmo fluxo de upload em dois passos de `FichaCriadaDto.imagemUrl`."
            },
            "dados": {
                "$ref": "#/components/schemas/FichaCriaturaDadosDto"
            },
            "motor": {
                "type": "string",
                "enum": [
                    "V4",
                    "V5"
                ],
                "description": "Motor de regras (m12-06): `V4` = 4.1.4, `V5` = 5.0.0. Ausente equivale a `V4`."
            }
        },
        "required": [
            "id",
            "campanhaId",
            "usuarioId",
            "nome",
            "cor",
            "imagemUrl",
            "dados"
        ],
        "additionalProperties": false,
        "description": "Saída de criação — a ficha de criatura criada (identidade/posse + documento de jogo).\n`campanhaId` `null` quando a criatura nasceu solta (m4-11), mesmo contrato de `FichaCriadaDto`."
    },
    "FichaCriaturaRecuperarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Entrada de recuperação individual — `id` vem do `@Param`, injetado pela controller (recuperação\nindividual sempre `{ id }`, nunca primitivo)."
    },
    "FichaCriaturaRecuperadaDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "campanhaId": {
                "type": "number"
            },
            "usuarioId": {
                "type": "number"
            },
            "nome": {
                "type": "string"
            },
            "cor": {
                "type": "string"
            },
            "imagemUrl": {
                "type": "string"
            },
            "imagemFoco": {
                "$ref": "#/components/schemas/FichaImagemFocoDto",
                "description": "Enquadramento do avatar — mesmo campo de `FichaRecuperadaDto.imagemFoco`."
            },
            "oculta": {
                "type": "boolean",
                "description": "Ficha oculta (m3-65) — mesmo campo de `FichaRecuperadaDto.oculta`."
            },
            "dados": {
                "$ref": "#/components/schemas/FichaCriaturaDadosDto"
            },
            "motor": {
                "type": "string",
                "enum": [
                    "V4",
                    "V5"
                ],
                "description": "Motor de regras (m12-06): `V4` = 4.1.4, `V5` = 5.0.0. Ausente equivale a `V4`."
            }
        },
        "required": [
            "id",
            "campanhaId",
            "usuarioId",
            "nome",
            "cor",
            "imagemUrl",
            "imagemFoco",
            "oculta",
            "dados"
        ],
        "additionalProperties": false,
        "description": "Saída da recuperação individual — a ficha de criatura completa. `campanhaId` `null` para uma\ncriatura solta (m4-11) — mesmo contrato de `FichaRecuperadaDto`."
    },
    "FichaCriaturaAlterarDto": {
        "type": "object",
        "properties": {
            "nome": {
                "type": "string"
            },
            "cor": {
                "type": "string"
            },
            "imagemFoco": {
                "$ref": "#/components/schemas/FichaImagemFocoDto",
                "description": "Enquadramento do avatar — mesmo campo de `FichaAlterarDto.imagemFoco`."
            },
            "oculta": {
                "type": "boolean"
            },
            "dados": {
                "$ref": "#/components/schemas/FichaCriaturaDadosDto"
            }
        },
        "required": [
            "nome",
            "dados"
        ],
        "additionalProperties": false,
        "description": "Entrada pública da alteração completa — `nome` + documento de jogo `dados`. Só o dono (o\nmestre) pode alterar (§14, `validarPermissaoEdicao` — reusada sem mudança)."
    },
    "FichaCriaturaAlteradaDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "campanhaId": {
                "type": "number"
            },
            "usuarioId": {
                "type": "number"
            },
            "nome": {
                "type": "string"
            },
            "cor": {
                "type": "string"
            },
            "imagemUrl": {
                "type": "string"
            },
            "imagemFoco": {
                "$ref": "#/components/schemas/FichaImagemFocoDto",
                "description": "Enquadramento do avatar — mesmo campo de `FichaAlteradaDto.imagemFoco`."
            },
            "oculta": {
                "type": "boolean"
            },
            "dados": {
                "$ref": "#/components/schemas/FichaCriaturaDadosDto"
            },
            "motor": {
                "type": "string",
                "enum": [
                    "V4",
                    "V5"
                ],
                "description": "Motor de regras (m12-06): `V4` = 4.1.4, `V5` = 5.0.0. Ausente equivale a `V4`."
            }
        },
        "required": [
            "id",
            "campanhaId",
            "usuarioId",
            "nome",
            "cor",
            "imagemUrl",
            "imagemFoco",
            "oculta",
            "dados"
        ],
        "additionalProperties": false,
        "description": "Saída da alteração — a ficha de criatura alterada. `campanhaId` `null` para uma criatura solta\n(m4-11)."
    },
    "FichaCriaturaVitalidadeAlterarDto": {
        "type": "object",
        "properties": {
            "vidaAtual": {
                "type": "number"
            }
        },
        "required": [
            "vidaAtual"
        ],
        "additionalProperties": false,
        "description": "Entrada da alteração pontual da Vida de uma criatura (m7-04) — o equivalente de\n`FichaVitalidadeAlterarDto` para o documento de criatura, onde `vidaAtual` mora no **topo** do\ndocumento e não em `dados.estado` (criatura não tem Energia). Existe para que o Encontro de\nCombate aplique dano/cura **na ficha**, fonte única do estado, sem regravar o documento inteiro\nnem reimplementar a regra fora do módulo dono."
    },
    "FichaCriaturaDadosDto": {
        "type": "object",
        "properties": {
            "identidade": {
                "$ref": "#/components/schemas/FichaCriaturaIdentidadeDto"
            },
            "registro": {
                "type": "string",
                "description": "Texto livre pro mestre catalogar a criatura no universo (ex.: \"SCP-049\") — opcional, sem\nformato imposto. Mesmo padrão de `FichaJogadorDadosDto.contrato`, mas sem rótulo fixo:\no valor exibido é o texto inteiro, não um sufixo de \"REGISTRO — \"."
            },
            "na": {
                "type": "string",
                "enum": [
                    "NULA",
                    "BAIXA",
                    "MEDIA",
                    "ALTA",
                    "EXTREMA",
                    "CATASTROFICA",
                    "APOCALIPTICA"
                ],
                "description": "Nível de Ameaça — impacto real da criatura livre por 24h, não dificuldade de combate."
            },
            "vd": {
                "type": "number",
                "description": "Valor de Desafio — meta de design definida como alvo antes de qualquer outro cálculo."
            },
            "atributos": {
                "$ref": "#/components/schemas/FichaAtributosDto",
                "description": "Valor **final** de cada atributo (Base do VD + Pontos de Ajuste + Realocação) — reusa\n`FichaAtributosDto` (mesmos 10 campos do jogador), sem redefinir (proibição #21)."
            },
            "modificadores": {
                "type": "object",
                "additionalProperties": true,
                "description": "Um modificador por atributo, distribuição fixa 2 Forte / 3 Médio / 3 Fraco / 2 Frágil\n(validada por `shared/regras/criatura`, não pelo tipo). Afeta só os testes de atributo\n(Atributo Efetivo) — nunca o valor salvo em `atributos`."
            },
            "tenacidade": {
                "type": "string",
                "enum": [
                    "DESCARTAVEL",
                    "FRAGIL",
                    "PADRAO",
                    "ROBUSTA",
                    "RESISTENTE",
                    "IMPLACAVEL",
                    "ABSOLUTA"
                ]
            },
            "vidaMaxima": {
                "type": "number",
                "description": "Snapshot: VD × multiplicador de Tenacidade (`m4-02`) — editável depois."
            },
            "vidaAtual": {
                "type": "number",
                "description": "Pode exceder `vidaMaxima` (mesma liberdade de edição de m3-10)."
            },
            "defesa": {
                "type": "number",
                "description": "Snapshot: 15 + VD ÷ 2 (`m4-02`) — editável depois. Criatura nunca reage a ataques\n(sem Esquivar/Bloquear); Contra-Ataque só existe quando `modificadores.luta` é `FORTE`\n(derivado, não persistido)."
            },
            "resistencias": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/FichaCriaturaResistenciaDto"
                },
                "description": "Soma dos `valor` ≤ Limite de Resistências (`2×VD`, +25% por Fraqueza extra além da 1ª)."
            },
            "fraquezas": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/FichaCriaturaResistenciaDto"
                },
                "description": "Ao menos 1 obrigatória; mínimo de cada `valor` é 5 ou metade da soma de resistências\n(o que for maior). Mesma forma de `FichaCriaturaResistenciaDto` — o campo (`resistencias`\n× `fraquezas`) já carrega a semântica; um segundo tipo estruturalmente idêntico seria\nduplicação sem ganho."
            },
            "regeneracao": {
                "$ref": "#/components/schemas/FichaCriaturaRegeneracaoDto",
                "description": "Ausente = sem Regeneração Natural (propriedade opcional, não existe por padrão)."
            },
            "porte": {
                "type": "string",
                "enum": [
                    "MINUSCULO",
                    "MEDIO",
                    "GRANDE",
                    "ENORME",
                    "GIGANTE",
                    "TITANICO",
                    "COLOSSAL"
                ]
            },
            "deslocamento": {
                "$ref": "#/components/schemas/FichaCriaturaDeslocamentoDto",
                "description": "Ao menos um modo preenchido; trocar de modo em combate é gratuito (regra de uso, não de forma)."
            },
            "cadencia": {
                "type": "string",
                "enum": [
                    "SINGULAR",
                    "DUPLA",
                    "TRIPLICE",
                    "FRENETICA"
                ]
            },
            "turnosPorRodada": {
                "type": "number",
                "description": "Quantidade efetiva de turnos; para Frenética é declarada pelo Mestre e deve ser ≥ 4."
            },
            "iniciativaBonus": {
                "type": "number",
                "description": "Bônus fixo somado à Iniciativa após a rolagem normal de XD6 de Destreza — Habilidade\nEspecial Passiva opcional (sugestão do guia: ~10% da VD). Ausente/`0` = sem bônus."
            },
            "ataques": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/FichaCriaturaAtaqueDto"
                }
            },
            "habilidades": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/FichaCriaturaHabilidadeDto"
                }
            },
            "anotacoes": {
                "type": "string",
                "description": "Texto livre — mesmo tratamento privado (só dono/mestre) da ficha de jogador."
            }
        },
        "required": [
            "identidade",
            "na",
            "vd",
            "atributos",
            "modificadores",
            "tenacidade",
            "vidaMaxima",
            "vidaAtual",
            "defesa",
            "resistencias",
            "fraquezas",
            "porte",
            "deslocamento",
            "cadencia",
            "ataques",
            "habilidades"
        ],
        "additionalProperties": false,
        "description": "Contrato tipado do documento JSONB `ficha.dados` para a **ficha de criatura** (Ameaça,\n`m4-01`). Forma final derivada de `docs/core/guia_de_mestre-v4.2.0.md` — \"Guia de Criação\nde Ameaças\" — o documento vence o código (proibição #27). Design fechado em `SCHEMA.md`\n(\"FichaCriaturaDadosDto\") antes desta task; aqui só se codifica.\n\n── Dois contratos, não um (decisão de abertura do M4) ───────────────────────\nCriatura e NPC **não compartilham forma** — a mecânica dos dois capítulos do guia\ndivergiu o suficiente para não valer a pena uma variação de um único DTO. Ver\n`FichaNpcDadosDto` (`m4-05`) para o contrato de NPC.\n\n── Sem Maestria ──────────────────────────────────────────────────────────────\nMaestria é mecânica exclusiva de jogador (decisão de abertura do M4) — não existe campo\nequivalente aqui.\n\n── Snapshot na criação + editável depois (mesma filosofia de m3-10) ─────────\n`vidaMaxima`/`vidaAtual` e `defesa` são calculados uma vez na criação\n(`shared/regras/criatura`, `m4-02`) e persistidos; o motor **não os recalcula** sobre\nedições posteriores — o Mestre pode ajustá-los livremente depois. A atual pode exceder a\nmáxima, mesma liberdade de edição da ficha de jogador.\n\n── Validação estrutural (SYSTEM.SPEC §11) ───────────────────────────────────\n`interface readonly` pura, como todos os DTOs do shared — sem class-validator (o backend\nnão liga `ValidationPipe`, decisão vigente do projeto). A validação de coerência de\ndomínio (soma de resistências ≤ limite, modificadores na distribuição fixa 2/3/3/2, ao\nmenos 1 fraqueza, ao menos 1 modo de deslocamento) é responsabilidade de\n`shared/regras/criatura` (`m4-02`), chamada pelo service (`m4-03`) antes de persistir."
    },
    "FichaCriaturaIdentidadeDto": {
        "type": "object",
        "properties": {
            "origem": {
                "type": "string",
                "enum": [
                    "SCP_ADAPTADO",
                    "ORIGINAL"
                ],
                "description": "Designação (nome da criação, \"algo lembrável, não um código técnico\") não tem campo aqui —\né `ficha.nome` (coluna relacional), editado sob o rótulo \"Designação\" em `CriaturaVisualizacao`.\nAntes desta task havia um campo `designacao` próprio, sincronizado com `ficha.nome` só no\ninstante da criação (`CriarCriatura`) e nunca mais depois — editar um sem o outro os\ndivergia (achado ao vivo, screenshot do autor). Fonte única agora, mesmo padrão de\n`FichaVisualizacao`/`ajusteNome` (ficha de jogador nunca teve essa duplicação)."
            },
            "conceito": {
                "type": "string",
                "description": "\"Linha de Conceito\" — uma única frase, o gancho de criação que guia tudo depois."
            },
            "naturezaFisica": {
                "type": "string"
            },
            "comportamento": {
                "type": "string",
                "enum": [
                    "CACADORA",
                    "TERRITORIAL",
                    "OPORTUNISTA",
                    "INDIFERENTE",
                    "INTELIGENTE",
                    "CAOTICA"
                ]
            },
            "motivacao": {
                "type": "string"
            },
            "ganchoUnico": {
                "type": "string",
                "description": "O detalhe que nenhum monstro convencional tem — o que os jogadores vão contar depois."
            },
            "temaHorror": {
                "type": "string",
                "description": "Opcional — o que a criatura representa (perda de controle, corpo, identidade…)."
            }
        },
        "required": [
            "origem",
            "conceito",
            "naturezaFisica",
            "comportamento",
            "motivacao",
            "ganchoUnico"
        ],
        "additionalProperties": false,
        "description": "Ficha de Identidade da criatura (`docs/core/guia_de_mestre-v4.2.0.md` — \"Guia de Criação\nde Ameaças\" > \"Identidade e Classificação\"). Preenchida **antes** de qualquer número —\na criatura precisa existir como conceito coerente primeiro."
    },
    "FichaCriaturaResistenciaDto": {
        "type": "object",
        "properties": {
            "tipo": {
                "type": "string",
                "enum": [
                    "Físico",
                    "Balístico",
                    "Explosão",
                    "Químico",
                    "Geral"
                ]
            },
            "subtipo": {
                "type": "string"
            },
            "valor": {
                "type": "number"
            }
        },
        "required": [
            "tipo",
            "subtipo",
            "valor"
        ],
        "additionalProperties": false,
        "description": "Uma resistência (ou fraqueza — mesma forma, usada nos dois campos) da criatura. `tipo`\nreusa `TipoDanoEnum` (não redefine — proibição #21); `subtipo` é texto livre para uma\nabertura mais específica dentro do tipo (ex.: \"Cortante\" dentro de Físico) — a cada 2\npontos de um subtipo só 1 ponto do Limite de Resistências é gasto (metade do custo de um\ntipo amplo). Resistência a `TipoDanoEnum.GERAL` conta em **dobro** no Limite. Numa\nfraqueza, `valor` é o dano adicional recebido (não dano filtrado) — crítico na fraqueza\nmultiplica em 3× (tipo amplo) ou 4× (subtipo), cálculo derivado, não persistido. Uma\ncriatura nunca tem resistência e fraqueza ao mesmo tipo/subtipo (validado por\n`shared/regras/criatura`)."
    },
    "FichaCriaturaRegeneracaoDto": {
        "type": "object",
        "properties": {
            "modo": {
                "type": "string",
                "enum": [
                    "PASSIVA",
                    "CONDICIONAL"
                ]
            },
            "intensidade": {
                "type": "string",
                "enum": [
                    "RESIDUAL",
                    "MODERADA",
                    "ALTA",
                    "SEVERA",
                    "IMPARAVEL"
                ]
            },
            "valor": {
                "type": "number"
            },
            "condicao": {
                "type": "string"
            }
        },
        "required": [
            "modo",
            "intensidade",
            "valor",
            "condicao"
        ],
        "additionalProperties": false,
        "description": "Regeneração Natural (opcional — campo `regeneracao` ausente na ficha = sem regeneração).\n`condicao` é obrigatória em texto quando `modo` é `CONDICIONAL` e `null` quando `PASSIVA`\n(validado por `shared/regras/criatura`, não pelo tipo). `valor` é absoluto — o % da Vida\nMáxima calculado **uma vez** na criação e registrado como número fixo."
    },
    "FichaCriaturaDeslocamentoDto": {
        "type": "object",
        "properties": {
            "terrestre": {
                "oneOf": [
                    {
                        "type": "number"
                    },
                    {
                        "type": "string"
                    }
                ]
            },
            "voador": {
                "oneOf": [
                    {
                        "type": "number"
                    },
                    {
                        "type": "string"
                    }
                ]
            },
            "aquatico": {
                "oneOf": [
                    {
                        "type": "number"
                    },
                    {
                        "type": "string"
                    }
                ]
            },
            "sobrenatural": {
                "oneOf": [
                    {
                        "type": "number"
                    },
                    {
                        "type": "string"
                    }
                ],
                "description": "Ignora terreno/obstáculos e reações; ver guia para as regras especiais de uso em jogo."
            }
        },
        "additionalProperties": false,
        "description": "Deslocamento da criatura — ao menos um modo preenchido (validado por\n`shared/regras/criatura`). Cada modo é independente e trocar entre os declarados não\nconsome ação. `terrestre` tem uma tabela de sugestão por Destreza no guia, mas o valor é\nsempre declarado pelo Mestre, nunca calculado automaticamente a partir do atributo. Cada modo\naceita `DeslocamentoValorEspecialEnum.INDETERMINADO` no lugar do número, para quando o Mestre\ndeclara o modo como sem limite prático (ex.: Sobrenatural sem alcance definido)."
    },
    "FichaCriaturaAtaqueDto": {
        "type": "object",
        "properties": {
            "nome": {
                "type": "string"
            },
            "teste": {
                "type": "string",
                "description": "Fórmula de teste (ex. `\"lutad20kh1+3\"`) — livre, não fica preso a um único atributo."
            },
            "custoAcao": {
                "type": "string",
                "enum": [
                    "ACAO_LIVRE",
                    "MOVIMENTO",
                    "PADRAO",
                    "COMPLETA",
                    "TURNO"
                ]
            },
            "dano": {
                "type": "string",
                "description": "Fórmula de dano (ex. `\"4D12+10[Físico]\"`) — o tipo de dano vai na própria fórmula, não é\nmais um campo à parte (`rolarFormula` já extrai a tag de tipo direto da expressão)."
            },
            "danoCritico": {
                "type": "string",
                "description": "Fórmula de dano crítico — independente de `dano`, o Mestre escreve o efeito exato."
            },
            "area": {
                "type": "boolean"
            },
            "efeito": {
                "type": "string",
                "description": "Condição/teste/efeito adicional além do dano — opcional."
            }
        },
        "required": [
            "nome",
            "teste",
            "custoAcao",
            "dano",
            "danoCritico",
            "area"
        ],
        "additionalProperties": false,
        "description": "Um ataque da criatura. `teste`, `dano` e `danoCritico` são texto livre na notação de dados\ndo sistema (ex. `\"4D12+10\"`) — a tabela de dano de referência por VD/custo de ação\n(`shared/regras/criatura`) é só **sugestão**, o Mestre pode divergir. `area: true` exige\nAção Completa por padrão e testa Destreza/Vigor do alvo contra a DT do teste de ataque da\ncriatura, em vez da Defesa individual (regra de uso, não de forma).\n\n`teste`/`danoCritico` viraram expressão livre (não mais `atributo: keyof FichaAtributosDto`\n+ dobra automática) porque um ataque de criatura pode testar/rolar mais dados do que o\nconvencional de um único atributo — o Mestre escreve a fórmula exata que quer, inclusive\nquando o \"crítico\" não é simplesmente o dobro do dano normal (ex.: muda o tipo de dano)."
    },
    "FichaCriaturaHabilidadeDto": {
        "type": "object",
        "properties": {
            "nome": {
                "type": "string"
            },
            "tipo": {
                "type": "string",
                "enum": [
                    "PASSIVA",
                    "ATIVA",
                    "GATILHO"
                ]
            },
            "descricao": {
                "type": "string"
            },
            "restricao": {
                "type": "string"
            }
        },
        "required": [
            "nome",
            "tipo",
            "descricao"
        ],
        "additionalProperties": false,
        "description": "Uma habilidade especial da criatura — propriedade da própria criatura, não selecionada de\num catálogo (diferente das habilidades de jogador). `restricao` é a frequência/condição\nde uso quando aplicável (ex.: \"uma vez por cena\", \"recarga de 3 turnos\")."
    },
    "FichaLeituraDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "nome": {
                "type": "string"
            },
            "partes": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/FichaLeituraParteDto"
                }
            }
        },
        "required": [
            "id",
            "nome",
            "partes"
        ],
        "additionalProperties": false,
        "description": "Uma ficha da 4.1.4 já em texto, para ser lida ao lado da cópia dela no Contratados 5 (m14-03). O\nsite novo não conhece as contas nem os catálogos da 4.1.4: tudo aqui chega pronto para mostrar."
    },
    "FichaLeituraParteDto": {
        "type": "object",
        "properties": {
            "parte": {
                "type": "string",
                "enum": [
                    "AGENTE",
                    "HABILIDADES",
                    "INVENTARIO",
                    "HISTORIA"
                ]
            },
            "secoes": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/FichaLeituraSecaoDto"
                },
                "description": "Só as que têm algo a mostrar."
            }
        },
        "required": [
            "parte",
            "secoes"
        ],
        "additionalProperties": false
    },
    "FichaLeituraSecaoDto": {
        "type": "object",
        "properties": {
            "titulo": {
                "type": "string"
            },
            "numeros": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/FichaLeituraNumeroDto"
                }
            },
            "itens": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/FichaLeituraItemDto"
                }
            },
            "texto": {
                "type": "string"
            }
        },
        "required": [
            "titulo",
            "numeros",
            "itens",
            "texto"
        ],
        "additionalProperties": false
    },
    "FichaLeituraNumeroDto": {
        "type": "object",
        "properties": {
            "nome": {
                "type": "string"
            },
            "valor": {
                "type": "string"
            }
        },
        "required": [
            "nome",
            "valor"
        ],
        "additionalProperties": false
    },
    "FichaLeituraItemDto": {
        "type": "object",
        "properties": {
            "nome": {
                "type": "string"
            },
            "etiqueta": {
                "type": "string",
                "description": "De onde vem ou o que é, como a categoria."
            },
            "valor": {
                "type": "string",
                "description": "À direita do nome, como a quantidade ou o custo."
            },
            "resumo": {
                "type": "string",
                "description": "Os números numa linha só."
            },
            "texto": {
                "type": "string"
            },
            "detalhes": {
                "type": "array",
                "items": {
                    "type": "string"
                },
                "description": "O que vai dentro dela, como as modificações."
            }
        },
        "required": [
            "nome",
            "etiqueta",
            "valor",
            "resumo",
            "texto",
            "detalhes"
        ],
        "additionalProperties": false,
        "description": "Uma linha de lista: habilidade, item, sequela. Texto vazio é o que ela não tem."
    },
    "FichaMediaReferenciaDto": {
        "type": "object",
        "properties": {
            "nivel": {
                "type": "number"
            },
            "prestigio": {
                "type": "number"
            }
        },
        "required": [
            "nivel"
        ],
        "additionalProperties": false,
        "description": "Valores de um agente já autorizado; a seleção do observador pertence à service."
    },
    "FichaMediasEsquadraoCalcularDto": {
        "type": "object",
        "properties": {
            "fichas": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/FichaMediaReferenciaDto"
                }
            }
        },
        "required": [
            "fichas"
        ],
        "additionalProperties": false,
        "description": "Entrada do agregado puro, sem identidade ou regras de permissão no motor."
    },
    "NpcCompetenciasDto": {
        "type": "object",
        "properties": {
            "quantidade": {
                "type": "number"
            },
            "dados": {
                "type": "number"
            },
            "faces": {
                "type": "number"
            }
        },
        "required": [
            "quantidade",
            "dados",
            "faces"
        ],
        "additionalProperties": false,
        "description": "Dados derivados da Categoria; nunca ajuste manual persistido."
    },
    "NpcTesteAtributoDto": {
        "type": "object",
        "properties": {
            "dados": {
                "$ref": "#/components/schemas/FichaNpcDadosDto"
            },
            "atributo": {
                "type": "string",
                "enum": [
                    "destreza",
                    "forca",
                    "luta",
                    "pontaria",
                    "vigor",
                    "intelecto",
                    "medicina",
                    "sentidos",
                    "social",
                    "vontade"
                ]
            },
            "margemCritico": {
                "type": "number"
            },
            "repeticoes": {
                "type": "number"
            }
        },
        "required": [
            "dados",
            "atributo"
        ],
        "additionalProperties": false,
        "description": "A ação explicita que todos os pools pertencem ao teste de atributo do NPC."
    },
    "NpcCategoriaConsultarDto": {
        "type": "object",
        "properties": {
            "categoria": {
                "type": "string",
                "enum": [
                    "CIVIL",
                    "OPERATIVO",
                    "VETERANO",
                    "ELITE",
                    "LENDARIO"
                ]
            }
        },
        "required": [
            "categoria"
        ],
        "additionalProperties": false,
        "description": "Categoria para consultar tabelas do guia de mestre — \"Guia de Criação de NPCs\"."
    },
    "NpcPontosLimiteDto": {
        "type": "object",
        "properties": {
            "pontosDistribuir": {
                "type": "number"
            },
            "limite": {
                "type": "number"
            }
        },
        "required": [
            "pontosDistribuir",
            "limite"
        ],
        "additionalProperties": false
    },
    "NpcAtributosCriacaoConsultarDto": {
        "type": "object",
        "properties": {
            "categoria": {
                "type": "string",
                "enum": [
                    "CIVIL",
                    "OPERATIVO",
                    "VETERANO",
                    "ELITE",
                    "LENDARIO"
                ]
            },
            "atributos": {
                "$ref": "#/components/schemas/FichaAtributosDto"
            },
            "lutaCivilLiberada": {
                "type": "boolean"
            },
            "pontariaCivilLiberada": {
                "type": "boolean"
            }
        },
        "required": [
            "categoria",
            "atributos",
            "lutaCivilLiberada",
            "pontariaCivilLiberada"
        ],
        "additionalProperties": false,
        "description": "Estado de criação; liberações narrativas de Civil não são persistidas no documento."
    },
    "NpcAtributosCriacaoDto": {
        "type": "object",
        "properties": {
            "distribuidos": {
                "type": "number"
            },
            "restantes": {
                "type": "number"
            },
            "violacoes": {
                "type": "array",
                "items": {
                    "type": "string"
                }
            }
        },
        "required": [
            "distribuidos",
            "restantes",
            "violacoes"
        ],
        "additionalProperties": false,
        "description": "Saldo de distribuição da criação; edição posterior usa apenas validação de cap."
    },
    "NpcAtributosValidarDto": {
        "type": "object",
        "properties": {
            "categoria": {
                "type": "string",
                "enum": [
                    "CIVIL",
                    "OPERATIVO",
                    "VETERANO",
                    "ELITE",
                    "LENDARIO"
                ]
            },
            "atributos": {
                "$ref": "#/components/schemas/FichaAtributosDto"
            }
        },
        "required": [
            "categoria",
            "atributos"
        ],
        "additionalProperties": false
    },
    "NpcVidaMaximaCalcularDto": {
        "type": "object",
        "properties": {
            "categoria": {
                "type": "string",
                "enum": [
                    "CIVIL",
                    "OPERATIVO",
                    "VETERANO",
                    "ELITE",
                    "LENDARIO"
                ]
            },
            "nivel": {
                "type": "number"
            },
            "vigor": {
                "type": "number"
            }
        },
        "required": [
            "categoria",
            "nivel",
            "vigor"
        ],
        "additionalProperties": false
    },
    "NpcDefesaBaseCalcularDto": {
        "type": "object",
        "properties": {
            "nivel": {
                "type": "number"
            }
        },
        "required": [
            "nivel"
        ],
        "additionalProperties": false
    },
    "NpcBloquearCalcularDto": {
        "type": "object",
        "properties": {
            "defesaBase": {
                "type": "number"
            },
            "vigor": {
                "type": "number"
            }
        },
        "required": [
            "defesaBase",
            "vigor"
        ],
        "additionalProperties": false
    },
    "NpcEsquivarCalcularDto": {
        "type": "object",
        "properties": {
            "defesaBase": {
                "type": "number"
            },
            "destreza": {
                "type": "number"
            }
        },
        "required": [
            "defesaBase",
            "destreza"
        ],
        "additionalProperties": false
    },
    "NpcEnergiaCalcularDto": {
        "type": "object",
        "properties": {
            "categoria": {
                "type": "string",
                "enum": [
                    "CIVIL",
                    "OPERATIVO",
                    "VETERANO",
                    "ELITE",
                    "LENDARIO"
                ]
            },
            "destreza": {
                "type": "number"
            }
        },
        "required": [
            "categoria",
            "destreza"
        ],
        "additionalProperties": false
    },
    "NpcEnergiaDto": {
        "type": "object",
        "properties": {
            "pool": {
                "type": "number"
            },
            "recarga": {
                "type": "number"
            }
        },
        "required": [
            "pool",
            "recarga"
        ],
        "additionalProperties": false,
        "description": "Energia inicial das Categorias que usam Pool + Recarga; demais retornam número."
    },
    "NpcDtAtributoCalcularDto": {
        "type": "object",
        "properties": {
            "nivel": {
                "type": "number"
            },
            "valorAtributo": {
                "type": "number"
            }
        },
        "required": [
            "nivel",
            "valorAtributo"
        ],
        "additionalProperties": false
    },
    "NpcVolumeHabilidadesDto": {
        "type": "object",
        "properties": {
            "totalMinimo": {
                "type": "number"
            },
            "totalMaximo": {
                "type": "number"
            },
            "passivasMinimas": {
                "type": "number"
            },
            "ativasMaximas": {
                "type": "number"
            },
            "limitePorTurno": {
                "type": "number"
            }
        },
        "required": [
            "totalMinimo",
            "totalMaximo",
            "passivasMinimas",
            "ativasMaximas",
            "limitePorTurno"
        ],
        "additionalProperties": false
    },
    "NpcVolumeHabilidadesValidarDto": {
        "type": "object",
        "properties": {
            "categoria": {
                "type": "string",
                "enum": [
                    "CIVIL",
                    "OPERATIVO",
                    "VETERANO",
                    "ELITE",
                    "LENDARIO"
                ]
            },
            "habilidades": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/FichaNpcHabilidadeDto"
                }
            }
        },
        "required": [
            "categoria",
            "habilidades"
        ],
        "additionalProperties": false
    },
    "FichaNpcValidadaDto": {
        "type": "object",
        "properties": {
            "violacoes": {
                "type": "array",
                "items": {
                    "type": "string"
                }
            }
        },
        "required": [
            "violacoes"
        ],
        "additionalProperties": false,
        "description": "Mesmo envelope de validação de coerência usado pela criatura."
    },
    "NpcLimiteModificacoesObterDto": {
        "type": "object",
        "properties": {
            "patenteEquivalente": {
                "type": "string",
                "enum": [
                    "AGENTE",
                    "OPERADOR",
                    "EXPERIENTE",
                    "VETERANO",
                    "FORCA_TAREFA",
                    "FORCA_TAREFA_ESPECIAL",
                    "OPERACOES_ESPECIAIS",
                    "LIDER_OPERACIONAL"
                ]
            }
        },
        "additionalProperties": false,
        "description": "Entrada de `obterLimiteModificacoesNpc`: a patente que o mestre escolheu para o NPC."
    },
    "NpcDefesasCalcularDto": {
        "type": "object",
        "properties": {
            "defesaBase": {
                "type": "number"
            },
            "bloquear": {
                "type": "number"
            },
            "esquivar": {
                "type": "number"
            },
            "inventario": {
                "type": "array",
                "items": {
                    "type": "object",
                    "additionalProperties": true
                }
            }
        },
        "required": [
            "defesaBase",
            "bloquear",
            "esquivar"
        ],
        "additionalProperties": false,
        "description": "Snapshots defensivos e equipamento do NPC, inclusive no recorte resumido de listagem."
    },
    "FichaNpcMorrendoResolverDto": {
        "type": "object",
        "properties": {
            "vidaAtual": {
                "type": "number"
            },
            "morrendo": {
                "type": "boolean"
            }
        },
        "required": [
            "vidaAtual",
            "morrendo"
        ],
        "additionalProperties": false,
        "description": "Estado corrente e pedido de remoção explícita de Morrendo."
    },
    "FichaNpcCriarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "nome": {
                "type": "string"
            },
            "cor": {
                "type": "string"
            },
            "dados": {
                "$ref": "#/components/schemas/FichaNpcDadosDto"
            }
        },
        "required": [
            "campanhaId",
            "nome",
            "dados"
        ],
        "additionalProperties": false,
        "description": "Criação pelo mestre; dono inferido da sessão, campanha null permite NPC solto."
    },
    "FichaNpcCriadaDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "campanhaId": {
                "type": "number"
            },
            "usuarioId": {
                "type": "number"
            },
            "tipo": {
                "type": "string"
            },
            "nome": {
                "type": "string"
            },
            "cor": {
                "type": "string"
            },
            "imagemUrl": {
                "type": "string"
            },
            "dados": {
                "$ref": "#/components/schemas/FichaNpcDadosDto"
            },
            "motor": {
                "type": "string",
                "enum": [
                    "V4",
                    "V5"
                ],
                "description": "Motor de regras (m12-06): `V4` = 4.1.4, `V5` = 5.0.0. Ausente equivale a `V4`."
            }
        },
        "required": [
            "id",
            "campanhaId",
            "usuarioId",
            "tipo",
            "nome",
            "cor",
            "imagemUrl",
            "dados"
        ],
        "additionalProperties": false,
        "description": "Documento criado, com tipo explícito e snapshots preservados."
    },
    "FichaNpcRecuperarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Consulta individual; id preenchido pela controller."
    },
    "FichaNpcRecuperadaDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "campanhaId": {
                "type": "number"
            },
            "usuarioId": {
                "type": "number"
            },
            "tipo": {
                "type": "string"
            },
            "nome": {
                "type": "string"
            },
            "cor": {
                "type": "string"
            },
            "imagemUrl": {
                "type": "string"
            },
            "imagemFoco": {
                "$ref": "#/components/schemas/FichaImagemFocoDto"
            },
            "oculta": {
                "type": "boolean"
            },
            "dados": {
                "$ref": "#/components/schemas/FichaNpcDadosDto"
            },
            "motor": {
                "type": "string",
                "enum": [
                    "V4",
                    "V5"
                ],
                "description": "Motor de regras (m12-06): `V4` = 4.1.4, `V5` = 5.0.0. Ausente equivale a `V4`."
            }
        },
        "required": [
            "id",
            "campanhaId",
            "usuarioId",
            "tipo",
            "nome",
            "cor",
            "imagemUrl",
            "imagemFoco",
            "oculta",
            "dados"
        ],
        "additionalProperties": false,
        "description": "Consulta autorizada; anotações omitidas para leitores."
    },
    "FichaNpcAlterarDto": {
        "type": "object",
        "properties": {
            "nome": {
                "type": "string"
            },
            "cor": {
                "type": "string"
            },
            "imagemFoco": {
                "$ref": "#/components/schemas/FichaImagemFocoDto"
            },
            "oculta": {
                "type": "boolean"
            },
            "dados": {
                "$ref": "#/components/schemas/FichaNpcDadosDto"
            }
        },
        "required": [
            "nome",
            "dados"
        ],
        "additionalProperties": false,
        "description": "Edição completa pelo dono/mestre; máximos não são recalculados."
    },
    "FichaNpcAlteradaDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "campanhaId": {
                "type": "number"
            },
            "usuarioId": {
                "type": "number"
            },
            "tipo": {
                "type": "string"
            },
            "nome": {
                "type": "string"
            },
            "cor": {
                "type": "string"
            },
            "imagemUrl": {
                "type": "string"
            },
            "imagemFoco": {
                "$ref": "#/components/schemas/FichaImagemFocoDto"
            },
            "oculta": {
                "type": "boolean"
            },
            "dados": {
                "$ref": "#/components/schemas/FichaNpcDadosDto"
            },
            "motor": {
                "type": "string",
                "enum": [
                    "V4",
                    "V5"
                ],
                "description": "Motor de regras (m12-06): `V4` = 4.1.4, `V5` = 5.0.0. Ausente equivale a `V4`."
            }
        },
        "required": [
            "id",
            "campanhaId",
            "usuarioId",
            "tipo",
            "nome",
            "cor",
            "imagemUrl",
            "imagemFoco",
            "oculta",
            "dados"
        ],
        "additionalProperties": false,
        "description": "Documento alterado, preservando posse e tipo."
    },
    "FichaNpcVitalidadeAlterarDto": {
        "type": "object",
        "properties": {
            "vidaAtual": {
                "type": "number"
            },
            "energiaAtual": {
                "type": "number"
            },
            "morrendo": {
                "type": "boolean"
            }
        },
        "additionalProperties": false,
        "description": "Ajuste pontual dos recursos e remoção explícita de Morrendo pelo mestre."
    },
    "NpcCategoriaReferenciaDto": {
        "type": "object",
        "properties": {
            "categoria": {
                "type": "string",
                "enum": [
                    "CIVIL",
                    "OPERATIVO",
                    "VETERANO",
                    "ELITE",
                    "LENDARIO"
                ]
            },
            "rotulo": {
                "type": "string"
            },
            "perfil": {
                "type": "string"
            },
            "nivelSugerido": {
                "type": "string"
            }
        },
        "required": [
            "categoria",
            "rotulo",
            "perfil",
            "nivelSugerido"
        ],
        "additionalProperties": false,
        "description": "Orientação narrativa da Categoria; faixa de Nível é sugestão, nunca trava."
    },
    "NpcCooperacaoConsultarDto": {
        "type": "object",
        "properties": {
            "cooperacao": {
                "type": "number"
            }
        },
        "required": [
            "cooperacao"
        ],
        "additionalProperties": false,
        "description": "Consulta do eixo social independente da Categoria."
    },
    "NpcCooperacaoReferenciaDto": {
        "type": "object",
        "properties": {
            "rotulo": {
                "type": "string"
            },
            "social": {
                "type": "string"
            },
            "combate": {
                "type": "string"
            }
        },
        "required": [
            "rotulo",
            "social",
            "combate"
        ],
        "additionalProperties": false,
        "description": "Faixa social e conduta tática inicial conforme o guia de mestre."
    },
    "NpcHabilidadeReferenciaDto": {
        "type": "object",
        "properties": {
            "categoria": {
                "type": "string",
                "enum": [
                    "CIVIL",
                    "OPERATIVO",
                    "VETERANO",
                    "ELITE",
                    "LENDARIO"
                ]
            },
            "habilidade": {
                "$ref": "#/components/schemas/FichaNpcHabilidadeDto"
            }
        },
        "required": [
            "categoria",
            "habilidade"
        ],
        "additionalProperties": false,
        "description": "Modelo pronto da Biblioteca de Referência do guia de mestre, por Categoria de origem."
    },
    "FichaNpcDadosDto": {
        "type": "object",
        "properties": {
            "identidadeNarrativa": {
                "$ref": "#/components/schemas/FichaNpcIdentidadeNarrativaDto"
            },
            "categoria": {
                "type": "string",
                "enum": [
                    "CIVIL",
                    "OPERATIVO",
                    "VETERANO",
                    "ELITE",
                    "LENDARIO"
                ]
            },
            "nivel": {
                "type": "number",
                "description": "0–20; a faixa sugerida da Categoria não restringe o Nível."
            },
            "cooperacao": {
                "type": "number",
                "description": "0–10; estado atual, independente da Categoria e mutável em jogo."
            },
            "atributos": {
                "$ref": "#/components/schemas/FichaAtributosDto",
                "description": "Reusa os dez atributos; Civil inicia com Luta/Pontaria 0, salvo exceção do mestre."
            },
            "competencias": {
                "type": "array",
                "items": {
                    "type": "string",
                    "enum": [
                        "destreza",
                        "forca",
                        "luta",
                        "pontaria",
                        "vigor",
                        "intelecto",
                        "medicina",
                        "sentidos",
                        "social",
                        "vontade"
                    ]
                },
                "description": "Ausência identifica legado não configurado; seleção explícita segue a Categoria."
            },
            "modificadoresTeste": {
                "type": "object",
                "additionalProperties": true,
                "description": "Ajustes manuais de resultado, separados do valor base do atributo."
            },
            "dadosTeste": {
                "type": "object",
                "additionalProperties": true,
                "description": "Ajustes manuais exclusivos do pool D20; não alteram dados de Competência."
            },
            "vidaMaxima": {
                "type": "number"
            },
            "vidaAtual": {
                "type": "number",
                "description": "Pode exceder a máxima editável, como nas demais fichas."
            },
            "condicoes": {
                "$ref": "#/components/schemas/FichaNpcCondicoesDto",
                "description": "Morrendo persiste após cura; ausência em documentos antigos equivale a false."
            },
            "defesaBase": {
                "type": "number"
            },
            "bloquear": {
                "type": "number"
            },
            "esquivar": {
                "type": "number"
            },
            "patenteEquivalente": {
                "type": "string",
                "enum": [
                    "AGENTE",
                    "OPERADOR",
                    "EXPERIENTE",
                    "VETERANO",
                    "FORCA_TAREFA",
                    "FORCA_TAREFA_ESPECIAL",
                    "OPERACOES_ESPECIAIS",
                    "LIDER_OPERACIONAL"
                ],
                "description": "Patente do agente escolhida pelo mestre dentro da faixa válida da `categoria` (Guia —\n\"Patente Equivalente\"; `shared/regras/npc` valida o subconjunto). Ausente = sem acesso a\nmodificações; Categoria Civil nunca recebe este campo (abaixo do piso do enum)."
            },
            "inventario": {
                "type": "array",
                "items": {
                    "type": "object",
                    "additionalProperties": true
                },
                "description": "Reusa o carrinho do agente (`CarrinhoItemDto`), sem o envelope `FichaInventarioDto` do\nJogador — NPC não tem amplificadores (Guia não os menciona). Ausente/`[]` = sem\nequipamento; NPC antigo continua legível. Categoria Civil não aceita Proteções/Explosivos."
            },
            "energia": {
                "$ref": "#/components/schemas/FichaNpcEnergiaDto"
            },
            "sanidade": {
                "$ref": "#/components/schemas/FichaNpcSanidadeDto"
            },
            "habilidades": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/FichaNpcHabilidadeDto"
                }
            },
            "condutaCombate": {
                "$ref": "#/components/schemas/FichaNpcCondutaCombateDto"
            },
            "anotacoes": {
                "type": "string",
                "description": "Texto privado do dono/mestre; o recorte de leitura é responsabilidade do backend."
            }
        },
        "required": [
            "identidadeNarrativa",
            "categoria",
            "nivel",
            "cooperacao",
            "atributos",
            "vidaMaxima",
            "vidaAtual",
            "defesaBase",
            "bloquear",
            "esquivar",
            "energia",
            "sanidade",
            "habilidades",
            "condutaCombate"
        ],
        "additionalProperties": false,
        "description": "Documento JSONB do NPC, conforme SCHEMA.md e o \"Guia de Criação de NPCs\" do guia de mestre.\nVida, Defesa e Energia são snapshots calculados na criação e editáveis depois (m3-10).\nDT varia com o atributo do contexto e não é persistida. Sem Maestria ou regras de jogador.\nValidação de domínio pertence a shared/regras/npc; este contrato não depende de framework."
    },
    "FichaNpcCondicoesDto": {
        "type": "object",
        "properties": {
            "morrendo": {
                "type": "boolean"
            }
        },
        "required": [
            "morrendo"
        ],
        "additionalProperties": false,
        "description": "Condição de saúde persistida; testes por turno e socorro permanecem narrativos."
    },
    "FichaNpcIdentidadeNarrativaDto": {
        "type": "object",
        "properties": {
            "nome": {
                "type": "string"
            },
            "funcao": {
                "type": "string"
            }
        },
        "required": [
            "nome",
            "funcao"
        ],
        "additionalProperties": false,
        "description": "Identidade biográfica e propósito operacional do NPC."
    },
    "FichaNpcEnergiaDto": {
        "type": "object",
        "properties": {
            "maxima": {
                "type": "number"
            },
            "atual": {
                "type": "number"
            },
            "recargaPorTurno": {
                "type": "number"
            }
        },
        "required": [
            "maxima",
            "atual",
            "recargaPorTurno"
        ],
        "additionalProperties": false,
        "description": "Civil: máxima/atual 0, recarga null. Operativo/Veterano: Reserva Fixa, recarga null.\nElite/Lendário: Pool + Recarga por turno; o uso em jogo não recarrega além da Pool máxima."
    },
    "FichaNpcSanidadeDto": {
        "type": "object",
        "properties": {
            "sequelas": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/FichaSequelaDto"
                }
            },
            "traumas": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/FichaTraumaDto"
                }
            }
        },
        "required": [
            "sequelas",
            "traumas"
        ],
        "additionalProperties": false,
        "description": "Mesmos registros do jogador; os efeitos no NPC são interpretados pelo mestre."
    },
    "FichaNpcHabilidadeDto": {
        "type": "object",
        "properties": {
            "nomeNeutro": {
                "type": "string"
            },
            "nomeNarrativo": {
                "type": "string"
            },
            "tipo": {
                "type": "string",
                "enum": [
                    "PASSIVA",
                    "ATIVA"
                ]
            },
            "custoEnergia": {
                "type": "number",
                "description": "Obrigatório nas Ativas; ausente/null nas Passivas, inclusive condicionais."
            },
            "descricao": {
                "type": "string"
            },
            "restricao": {
                "type": "string"
            }
        },
        "required": [
            "nomeNeutro",
            "tipo",
            "descricao"
        ],
        "additionalProperties": false,
        "description": "Habilidade própria do NPC, extensão de sua biografia; não é um item de catálogo."
    },
    "FichaNpcCondutaCombateDto": {
        "type": "object",
        "properties": {
            "gatilhosFuga": {
                "type": "string"
            },
            "prioridadesAlvo": {
                "type": "string"
            },
            "reacaoFerimentoSevero": {
                "type": "string"
            }
        },
        "required": [
            "gatilhosFuga",
            "prioridadesAlvo",
            "reacaoFerimentoSevero"
        ],
        "additionalProperties": false,
        "description": "Roteiro narrativo de comportamento em combate, sem automação de ações."
    },
    "FichaCriarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "usuarioId": {
                "type": "number"
            },
            "nome": {
                "type": "string"
            },
            "cor": {
                "type": "string",
                "description": "Cor de identidade visual da ficha (m3-61) — hex de 6 dígitos (`#rrggbb`) ou `null`/ausente\n(cai no `--accent` de quem visualiza). Coluna relacional, ao lado de `nome` — nunca dentro do\nJSONB `dados`. **Não confundir com `--accent`**: aquele é a cor de tema por **usuário**\n(`TemaService`); esta é a identidade visual da **ficha**, igual para todo mundo que a vê."
            },
            "dados": {
                "$ref": "#/components/schemas/FichaJogadorDadosDto"
            }
        },
        "required": [
            "nome",
            "dados"
        ],
        "additionalProperties": false,
        "description": "Entrada de criação de ficha de jogador — com `campanhaId`, a ficha entra na campanha\ninformada; **omitido/`null`** (m3-28), a ficha nasce **solta** no acervo do dono (sem\n`validarMembro`, sem afordance de escolher outro dono — `usuarioId` só se aplica dentro de\numa campanha). `usuarioId` é o dono; **omitido, é o usuário autenticado** (a própria ficha).\nUm `usuarioId` diferente do autenticado só é aceito se o autenticado for o **mestre** da\ncampanha (§14 — \"criar ficha de jogador\": dono só a própria, mestre sem restrição) — do\ncontrário a service recusa com `UnauthorizedAccessException`. O `dados` é o documento de\njogo completo (validado contra `shared/regras` na service antes de persistir)."
    },
    "FichaCriadaDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "campanhaId": {
                "type": "number"
            },
            "usuarioId": {
                "type": "number"
            },
            "nome": {
                "type": "string"
            },
            "cor": {
                "type": "string",
                "description": "Cor de identidade visual (m3-61) — ver {@link FichaCriarDto.cor}."
            },
            "imagemUrl": {
                "type": "string",
                "description": "URL do avatar da ficha (m3-62) — sempre `null` na criação: a ficha nasce sem `id` para o\nendpoint dedicado (`POST /ficha/:id/imagem`), então o upload é um segundo request, em\nsequência, feito pelo cliente logo após este retornar."
            },
            "dados": {
                "$ref": "#/components/schemas/FichaJogadorDadosDto"
            },
            "motor": {
                "type": "string",
                "enum": [
                    "V4",
                    "V5"
                ],
                "description": "Motor de regras (m12-06): `V4` = 4.1.4, `V5` = 5.0.0. Ausente equivale a `V4`."
            }
        },
        "required": [
            "id",
            "campanhaId",
            "usuarioId",
            "nome",
            "cor",
            "imagemUrl",
            "dados"
        ],
        "additionalProperties": false,
        "description": "Saída de criação — a ficha criada (identidade/posse + documento de jogo). `campanhaId`\n`null` quando a ficha nasceu solta no acervo (m3-28)."
    },
    "FichaListarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId"
        ],
        "additionalProperties": false,
        "description": "Entrada da listagem de fichas de uma campanha — o `campanhaId` vem do `@Query`, injetado no\nDTO pela controller. O recorte visível depende do papel do autor (§14): o mestre vê todas as\nfichas da campanha; um membro vê as próprias e as concedidas (`usuario_ficha_acesso`). A saída\né sempre resumida (`FichaResumoDto`)."
    },
    "FichaMediasEsquadraoDto": {
        "type": "object",
        "properties": {
            "mediaNivel": {
                "type": "number"
            },
            "mediaPrestigio": {
                "type": "number"
            },
            "quantidade": {
                "type": "number"
            }
        },
        "required": [
            "mediaNivel",
            "mediaPrestigio",
            "quantidade"
        ],
        "additionalProperties": false,
        "description": "Saída da média de Nível/Prestígio dos agentes (`JOGADOR`) ativos de uma campanha — recorte\ncalculado (`Entidade + Recorte + Dto`, sem verbo), consumido pelo guia de criação ao aplicar\n\"Iniciando um Novo Agente\" (`docs/core/sistema-v4.1.5.md`). Considera somente os agentes que\no observador pode visualizar, pelo mesmo árbitro de `listarFichas`: dono inclui a própria\noculta, mestre inclui todas; concessão suspensa não inclui a oculta alheia. Criaturas/NPCs\nnão entram. Reusa `FichaListarDto` como entrada; `quantidade = 0` significa nenhum agente\nautorizado no recorte, com médias `0`, sem inferir o conjunto oculto da campanha."
    },
    "FichaResumoDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "campanhaId": {
                "type": "number"
            },
            "campanhaNome": {
                "type": "string"
            },
            "usuarioId": {
                "type": "number"
            },
            "nome": {
                "type": "string"
            },
            "cor": {
                "type": "string",
                "description": "Cor de identidade visual (m3-61) — ver {@link FichaCriarDto.cor}. Alimenta o avatar do mini-card."
            },
            "tipo": {
                "type": "string",
                "enum": [
                    "JOGADOR",
                    "CRIATURA",
                    "NPC"
                ],
                "description": "Tipo da ficha (`m4-04`) — `JOGADOR`/`CRIATURA`/`NPC`. Alimenta a divisão da coluna\n\"Esquadrão\" (jogador) × \"Criaturas\" no painel da campanha; os campos abaixo (`classe`/\n`arquetipo`/`nivel`) só fazem sentido para `JOGADOR` — numa `CRIATURA` saem `null`/`0` e o\nmini-card usa `na` no lugar. Opcional (não `undefined` em produção — a query sempre resolve\nvia `JOIN tipo_ficha`) só para não obrigar todo fixture de teste pré-m4-04 a declarar o campo;\no front trata ausência como \"não é criatura\" (mesmo efeito de `JOGADOR`)."
            },
            "categoria": {
                "type": "string",
                "enum": [
                    "CIVIL",
                    "OPERATIVO",
                    "VETERANO",
                    "ELITE",
                    "LENDARIO"
                ],
                "description": "Categoria do NPC; ausente nos outros tipos. Não altera o snapshot da ficha."
            },
            "na": {
                "type": "string",
                "enum": [
                    "NULA",
                    "BAIXA",
                    "MEDIA",
                    "ALTA",
                    "EXTREMA",
                    "CATASTROFICA",
                    "APOCALIPTICA"
                ],
                "description": "Nível de Ameaça (`FichaCriaturaDadosDto.na`) — só presente numa ficha `CRIATURA`."
            },
            "vd": {
                "type": "number",
                "description": "Valor de Desafio (`FichaCriaturaDadosDto.vd`) — só presente numa ficha `CRIATURA`. Alimenta o\nseletor de combatentes do Encontro, que mostra NA + VD no lugar de classe/nível."
            },
            "registro": {
                "type": "string",
                "description": "Registro/contrato de catalogação (`FichaCriaturaDadosDto.registro`, ex.: \"SCP-049\") — só presente numa ficha `CRIATURA`."
            },
            "porte": {
                "type": "string",
                "enum": [
                    "MINUSCULO",
                    "MEDIO",
                    "GRANDE",
                    "ENORME",
                    "GIGANTE",
                    "TITANICO",
                    "COLOSSAL"
                ],
                "description": "Porte (`FichaCriaturaDadosDto.porte`) — só presente numa ficha `CRIATURA`."
            },
            "comportamento": {
                "type": "string",
                "enum": [
                    "CACADORA",
                    "TERRITORIAL",
                    "OPORTUNISTA",
                    "INDIFERENTE",
                    "INTELIGENTE",
                    "CAOTICA"
                ],
                "description": "Comportamento (`FichaCriaturaDadosDto.identidade.comportamento`) — só presente numa ficha `CRIATURA`."
            },
            "classe": {
                "type": "string",
                "enum": [
                    "COMBATENTE",
                    "ESPECIALISTA",
                    "SUPORTE",
                    "EXPERIMENTO_BESTIAL",
                    "EXPERIMENTO_ARTIFICIAL",
                    "EXPERIMENTO_HIBRIDO",
                    "CIVIL"
                ]
            },
            "arquetipo": {
                "type": "string",
                "enum": [
                    "LUTADOR",
                    "MERCENARIO",
                    "VANGUARDA",
                    "ENGENHEIRO",
                    "ASSASSINO",
                    "ACADEMICO",
                    "PARAMEDICO",
                    "DIPLOMATA",
                    "COMANDANTE"
                ]
            },
            "nivel": {
                "type": "number"
            },
            "vidaAtual": {
                "type": "number"
            },
            "vidaMaxima": {
                "type": "number"
            },
            "energiaAtual": {
                "type": "number"
            },
            "energiaMaxima": {
                "type": "number"
            },
            "morrendo": {
                "type": "boolean"
            },
            "machucado": {
                "type": "boolean"
            },
            "inconsciente": {
                "type": "boolean"
            },
            "prestigio": {
                "type": "number",
                "description": "Prestígio — alimenta a Patente exibida no mini-card (`rotuloPatente`, calculada no cliente)."
            },
            "defesa": {
                "type": "number",
                "description": "Defesa/Esquiva/Bloqueio — derivados persistidos (`FichaDerivadosDto`, m3-10), lidos direto do\nJSONB sem fallback calculado (o resumo não tem atributos/habilidades para recalcular ao vivo).\n`undefined` numa ficha sem `derivados` salvo (retrocompat) ou cuja classe não os possui (Civil)."
            },
            "esquiva": {
                "type": "number"
            },
            "bloqueio": {
                "type": "number"
            },
            "contraAtaque": {
                "type": "number",
                "description": "Contra-Ataque — snapshot `derivados` **ou**, se `undefined` (a habilidade \"Contra-Ataque\" entrou\nna ficha depois da criação, sem cascata de `ajustarHabilidades` — m3-13), o `FichaService`\nrecalcula ao vivo (`calcularDerivados`, `shared/regras/agente/derivados`) a partir de\n`FichaResumoInternoDto.atributos`/`habilidades` — mesmo fallback \"stored > calculado\" da tela da\nprópria ficha (m3-10). `undefined` só quando nenhuma habilidade concede contra-ataque."
            },
            "personalidade": {
                "type": "string",
                "description": "Personalidade e nome da Origem (`FichaIdentidadeDto`, m3-23) — `null`/ausente sem Identidade definida."
            },
            "origemNome": {
                "type": "string"
            },
            "imagemUrl": {
                "type": "string",
                "description": "URL do avatar da ficha (m3-62) — `null` sem imagem definida (cai no placeholder decorativo)."
            },
            "sobrecarregado": {
                "type": "boolean",
                "description": "`true` quando o peso do inventário excede o Inventário Máximo (aviso, não trava —\n`sistema-v4.1.3.md`). Calculado com exatidão pelo `FichaService` via `calcularResumoCompras`\n(`shared/regras/compras`) — o mesmo motor que a aba Inventário usa —, não uma aproximação: o\n`FichaResumoInternoDto` que a repository devolve carrega os campos brutos (itens/amplificadores/\ndinheiro/vontade/inventário base) que a fórmula precisa, e o service os reduz a este único\nbooleano antes de expor o resumo público. `undefined` numa ficha sem `derivados.inventarioMaximo`\nsalvo (retrocompat) — sem o máximo não há o que comparar."
            },
            "motor": {
                "type": "string",
                "enum": [
                    "V4",
                    "V5"
                ],
                "description": "Motor de regras (m12-06): `V4` = 4.1.4, `V5` = 5.0.0. Ausente equivale a `V4`."
            }
        },
        "required": [
            "id",
            "campanhaId",
            "campanhaNome",
            "usuarioId",
            "nome",
            "classe",
            "arquetipo",
            "nivel",
            "vidaAtual",
            "energiaAtual",
            "morrendo",
            "machucado",
            "inconsciente",
            "imagemUrl"
        ],
        "additionalProperties": false,
        "description": "Item de listagem — recorte enxuto da ficha, com os campos de jogo lidos do JSONB\n(`dados->>'classe'`, `dados->>'nivel'` — §10.4). `usuarioId` é o dono, para o front distinguir\n\"minha ficha\" das demais.\n\nVida/Energia + as três condições rastreadas (`morrendo`/`machucado`/`inconsciente` —\n`sistema-v4.1.3.md`, \"Condições\") entraram para alimentar o mini-card de ficha embutido no\ndetalhe da campanha (m2-16) sem precisar do documento completo — continua um recorte, não o\n`dados` inteiro (§14/§10.4: a listagem nunca expõe inventário/habilidades/sequelas de terceiros).\n`vidaMaxima`/`energiaMaxima` seguem opcionais (retrocompat de `FichaEstadoDto`, m3-10 — fichas\nsem snapshot); as três condições vêm sempre resolvidas (`false` quando ausentes no documento).\n`arquetipo` acompanha `classe` para o mini-card mostrar \"Classe - Arquétipo\" — `null` quando a\nclasse é uma subclasse Experimento ou `CIVIL` (mesma regra de `FichaJogadorDadosDto.arquetipo`).\n\n`campanhaId`/`campanhaNome` (m3-28) alimentam o **chip de campanha** do acervo (`/fichas`,\n`FichaAcervo`) — `null`/`null` para uma ficha solta (\"Sem campanha\"). O mesmo recorte também\natende a listagem campanha-scoped (`listarPorCampanha`/`listarVisiveisParaUsuario`), onde os\ndois campos são redundantes (a campanha já é conhecida pela rota) mas inofensivos."
    },
    "FichaAcervoListarDto": {
        "type": "object",
        "properties": {
            "usuarioId": {
                "type": "number"
            }
        },
        "required": [
            "usuarioId"
        ],
        "additionalProperties": false,
        "description": "Entrada da listagem do **acervo** (m3-28) — todas as fichas do dono, com e sem campanha\n(`FichaRepository.listarPorUsuario`). `usuarioId` é sempre o autenticado (`@ActiveUser().sub`),\nmontado pela controller — mesmo padrão de `CampanhaListarDto`. A saída é a `FichaResumoDto`\n(com `campanhaId`/`campanhaNome` resolvidos) — sem DTO de item dedicado."
    },
    "FichaRecuperarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Entrada de recuperação individual — o `id` vem do `@Param`, injetado no DTO pela controller\n(recuperação individual sempre `{ id }`, nunca primitivo)."
    },
    "FichaRecuperadaDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "campanhaId": {
                "type": "number"
            },
            "usuarioId": {
                "type": "number"
            },
            "nome": {
                "type": "string"
            },
            "cor": {
                "type": "string",
                "description": "Cor de identidade visual (m3-61) — ver {@link FichaCriarDto.cor}."
            },
            "imagemUrl": {
                "type": "string",
                "description": "URL do avatar da ficha (m3-62) — ver {@link FichaCriadaDto.imagemUrl}."
            },
            "imagemFoco": {
                "$ref": "#/components/schemas/FichaImagemFocoDto",
                "description": "Enquadramento do avatar — ver {@link FichaImagemFocoDto}. `null` sem ajuste definido."
            },
            "oculta": {
                "type": "boolean",
                "description": "Ficha oculta (m3-65) — `true` some completamente de qualquer jogador que não seja o dono ou o mestre."
            },
            "tipo": {
                "type": "string",
                "enum": [
                    "JOGADOR",
                    "CRIATURA",
                    "NPC"
                ],
                "description": "Tipo da ficha (m4-11) — `JOGADOR`/`CRIATURA`/`NPC`, resolvido via `JOIN tipo_ficha` só em\n`FichaRepository.recuperarPorId` (mesma tradução `codigo ↔ id` de `colunasResumo()`,\n§10.2.12). Habilita `FichaService.atribuirCampanha`/`duplicarFicha` a ramificar por tipo sem\nreconsultar o banco. Opcional pelo mesmo motivo de `FichaResumoDto.tipo`: as demais queries\nque devolvem este formato (`alterarFicha`, `alterarVitalidade`…) não têm o `JOIN` e não\nprecisam dele — ausência equivale a `JOGADOR`, nunca lido fora do par\n`atribuirCampanha`/`duplicarFicha`."
            },
            "dados": {
                "$ref": "#/components/schemas/FichaJogadorDadosDto"
            },
            "motor": {
                "type": "string",
                "enum": [
                    "V4",
                    "V5"
                ],
                "description": "Motor de regras (m12-06): `V4` = 4.1.4, `V5` = 5.0.0. Ausente equivale a `V4`."
            }
        },
        "required": [
            "id",
            "campanhaId",
            "usuarioId",
            "nome",
            "cor",
            "imagemUrl",
            "imagemFoco",
            "oculta",
            "dados"
        ],
        "additionalProperties": false,
        "description": "Saída da recuperação individual — a ficha completa (identidade/posse + documento de jogo).\n`campanhaId` `null` para uma ficha solta no acervo (m3-28)."
    },
    "FichaPreviaJogadorRecuperarDto": {
        "type": "object",
        "properties": {
            "fichaId": {
                "type": "number"
            },
            "usuarioAlvoId": {
                "type": "number"
            }
        },
        "required": [
            "fichaId",
            "usuarioAlvoId"
        ],
        "additionalProperties": false,
        "description": "Entrada da recuperação de ficha completa para a **prévia de jogador** (`m8-espectadores-\ncampanha`, m8-04) — complemento `PreviaJogador` antes do verbo, campos explícitos (composta,\nnão `{ id }`, mesmo padrão de `CampanhaMembroInternoRecuperarDto`). Só o mestre da campanha\npode requisitar; a visibilidade/redação de `dados` (`omitirCamposPrivados`) é calculada com a\nidentidade do **alvo** (`usuarioAlvoId`), nunca do mestre — a service nunca reimplementa a\nregra de `validarPermissaoVisualizacao`, só a avalia para outro usuário."
    },
    "FichaAlterarDto": {
        "type": "object",
        "properties": {
            "nome": {
                "type": "string"
            },
            "cor": {
                "type": "string",
                "description": "Cor de identidade visual (m3-61) — ver {@link FichaCriarDto.cor}. Sem trava de imutabilidade."
            },
            "imagemFoco": {
                "$ref": "#/components/schemas/FichaImagemFocoDto",
                "description": "Enquadramento do avatar — ver {@link FichaImagemFocoDto}. Ausente/`null` limpa o ajuste."
            },
            "oculta": {
                "type": "boolean",
                "description": "Ficha oculta (m3-65) — ver {@link FichaRecuperadaDto.oculta}. Ausente equivale a `false`."
            },
            "dados": {
                "$ref": "#/components/schemas/FichaJogadorDadosDto"
            }
        },
        "required": [
            "nome",
            "dados"
        ],
        "additionalProperties": false,
        "description": "Entrada pública da alteração completa da ficha — `nome` + documento de jogo `dados`. Só o dono\nou o mestre podem alterar (§14); a permissão e a validação via `shared/regras` são arbitradas\nna service. O `id` vem no DTO interno (nunca `alterar(id, dados)`)."
    },
    "FichaAlteradaDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "campanhaId": {
                "type": "number"
            },
            "usuarioId": {
                "type": "number"
            },
            "nome": {
                "type": "string"
            },
            "cor": {
                "type": "string",
                "description": "Cor de identidade visual (m3-61) — ver {@link FichaCriarDto.cor}."
            },
            "imagemUrl": {
                "type": "string",
                "description": "URL do avatar da ficha (m3-62) — ver {@link FichaCriadaDto.imagemUrl}. Preservado — `alterarFicha` nunca o toca."
            },
            "imagemFoco": {
                "$ref": "#/components/schemas/FichaImagemFocoDto",
                "description": "Enquadramento do avatar — ver {@link FichaImagemFocoDto}."
            },
            "oculta": {
                "type": "boolean",
                "description": "Ficha oculta (m3-65) — ver {@link FichaRecuperadaDto.oculta}."
            },
            "dados": {
                "$ref": "#/components/schemas/FichaJogadorDadosDto"
            },
            "motor": {
                "type": "string",
                "enum": [
                    "V4",
                    "V5"
                ],
                "description": "Motor de regras (m12-06): `V4` = 4.1.4, `V5` = 5.0.0. Ausente equivale a `V4`."
            }
        },
        "required": [
            "id",
            "campanhaId",
            "usuarioId",
            "nome",
            "cor",
            "imagemUrl",
            "imagemFoco",
            "oculta",
            "dados"
        ],
        "additionalProperties": false,
        "description": "Saída da alteração — a ficha alterada. `campanhaId` `null` para uma ficha solta (m3-28)."
    },
    "FichaExcluirDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Entrada da exclusão (soft delete) — o `id` vem do `@Param`. Só o dono ou o mestre podem."
    },
    "FichaImagemFocoDto": {
        "type": "object",
        "properties": {
            "x": {
                "type": "number"
            },
            "y": {
                "type": "number"
            },
            "escala": {
                "type": "number"
            }
        },
        "required": [
            "x",
            "y",
            "escala"
        ],
        "additionalProperties": false,
        "description": "Enquadramento do avatar (crop-pan, ajuste pós-mockup) — metadado puro, sem processamento de\nimagem no servidor (`m3-62` deixou \"crop/editor de imagem no client\" fora de escopo; isto é a\nretomada, sem `sharp`). `x`/`y` são percentuais (0–100) do ponto da imagem ampliada que fica\ncentralizado na caixa, e `escala` é o multiplicador de zoom (1–3). No client os três viram um\núnico `transform: translate()+scale()` (ver `estiloTransformEnquadramento`,\n`frontend/src/app/shared/enquadramento-imagem.util.ts`) — sem margem de arrasto até dar zoom.\n`null`/ausente equivale a `escala: 1` (sem zoom, avatar centralizado) — fichas existentes sem\najuste não mudam de aparência. Persistido junto de `imagemUrl` (coluna `imagem_foco`, JSONB)\nmas **não** pelo endpoint de upload (`POST /ficha/:id/imagem`, multipart): viaja pelo\n`PUT /ficha/:id` genérico, como `cor`, porque é só números — dá para reajustar sem reenviar o\narquivo."
    },
    "FichaImagemArquivoDto": {
        "type": "object",
        "properties": {
            "conteudo": {
                "type": "object",
                "additionalProperties": true
            },
            "mimetype": {
                "type": "string"
            },
            "tamanho": {
                "type": "number"
            }
        },
        "required": [
            "conteudo",
            "mimetype",
            "tamanho"
        ],
        "additionalProperties": false,
        "description": "Conteúdo bruto de um arquivo enviado por upload — value-object sem entidade nem verbo\n(`dto-conventions`). `conteudo` é `Uint8Array` (não `Buffer`, tipo Node-only) — o mesmo dado\ndo buffer do Multer, que é uma `Buffer` (subtipo estrutural de `Uint8Array`)."
    },
    "FichaImagemAlterarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "arquivo": {
                "$ref": "#/components/schemas/FichaImagemArquivoDto"
            }
        },
        "required": [
            "id",
            "arquivo"
        ],
        "additionalProperties": false,
        "description": "Entrada da troca de avatar — o `id` vem do `@Param`; `arquivo` é montado pela controller a\npartir do `Express.Multer.File` (`FileInterceptor('arquivo')`). MIME (`image/jpeg`/`png`/\n`webp`) e tamanho máximo são validados na service (`BusinessException` se falhar)."
    },
    "FichaImagemExcluirDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Entrada da remoção do avatar — o `id` vem do `@Param`. Só o dono ou o mestre podem."
    },
    "FichaImagemAlteradaDto": {
        "type": "object",
        "properties": {
            "imagemUrl": {
                "type": "string"
            }
        },
        "required": [
            "imagemUrl"
        ],
        "additionalProperties": false,
        "description": "Saída da troca/remoção do avatar — a nova `imagemUrl` (`null` após remover)."
    },
    "FichaCampanhaAtribuirDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId"
        ],
        "additionalProperties": false,
        "description": "Entrada da atribuição — o `id` da ficha vem do `@Param`, injetado no DTO pela controller."
    },
    "FichaCampanhaAtribuidaDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "campanhaId": {
                "type": "number"
            }
        },
        "required": [
            "id",
            "campanhaId"
        ],
        "additionalProperties": false,
        "description": "Saída da atribuição — a ficha e sua campanha atual (ou `null`, se desatribuída)."
    },
    "FichaDuplicarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Entrada da duplicação (m3-52, item 26) — o `id` da ficha **original** vem do `@Param`, injetado\nno DTO pela controller. Só o dono ou o mestre da ficha original podem duplicar (§14, mesma regra\nde `validarPermissaoEdicao`); o clone pertence sempre a quem duplicou, nunca ao dono original. A\nsaída reaproveita `FichaCriadaDto` — a duplicação **é** uma criação (`duplicarFicha` reusa\n`criarFicha` por inteiro), sem um DTO de saída dedicado para o mesmo formato."
    },
    "FichaAcessoConcederDto": {
        "type": "object",
        "properties": {
            "fichaId": {
                "type": "number"
            },
            "usuarioId": {
                "type": "number"
            }
        },
        "required": [
            "fichaId",
            "usuarioId"
        ],
        "additionalProperties": false,
        "description": "Entrada da concessão de acesso de visualização — o `fichaId` vem do `@Param`, injetado no DTO\npela controller; o `usuarioId` (membro alvo da concessão) vem do corpo. Só o dono ou o mestre\nconcedem (§14); a permissão é arbitrada na service."
    },
    "FichaAcessoConcedidoDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "fichaId": {
                "type": "number"
            },
            "usuarioId": {
                "type": "number"
            }
        },
        "required": [
            "id",
            "fichaId",
            "usuarioId"
        ],
        "additionalProperties": false,
        "description": "Saída da concessão — a linha de `usuario_ficha_acesso` criada (ou a já existente, idempotente)."
    },
    "FichaAcessoRevogarDto": {
        "type": "object",
        "properties": {
            "fichaId": {
                "type": "number"
            },
            "usuarioId": {
                "type": "number"
            }
        },
        "required": [
            "fichaId",
            "usuarioId"
        ],
        "additionalProperties": false,
        "description": "Entrada da revogação de acesso — `fichaId` e `usuarioId` vêm do `@Param`, injetados no DTO pela\ncontroller. Revogação é soft delete (proibição #14); só o dono ou o mestre revogam (§14)."
    },
    "FichaAcessoRevogadoDto": {
        "type": "object",
        "properties": {
            "fichaId": {
                "type": "number"
            },
            "usuarioId": {
                "type": "number"
            }
        },
        "required": [
            "fichaId",
            "usuarioId"
        ],
        "additionalProperties": false,
        "description": "Saída da revogação — confirmação do par (ficha, usuário) cuja concessão foi revogada."
    },
    "FichaSalaSairDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Mensagem de infraestrutura para abandonar uma sala de ficha no Socket.IO."
    },
    "FichaVisibilidadeAlteradaDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId"
        ],
        "additionalProperties": false,
        "description": "Evento de tempo real que invalida a listagem autorizada de fichas de uma campanha. O payload é\ndeliberadamente mínimo: não revela o novo estado de visibilidade, dados da ficha nem **qual**\nficha mudou (fix-ficha-oculta-eventos-campanha — o `fichaId` identificaria a ficha oculta de\nterceiro para toda a sala ampla `campanha:<id>`). Cada cliente refaz o GET no próprio recorte."
    },
    "FichaCampanhaRecortesAlteradosDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "fichas": {
                "type": "boolean"
            },
            "membros": {
                "type": "boolean"
            }
        },
        "required": [
            "campanhaId",
            "fichas",
            "membros"
        ],
        "additionalProperties": false,
        "description": "Evento de tempo real que invalida somente as projeções de campanha realmente afetadas por uma\nmutação de ficha. A service compara o estado persistido anterior/posterior; o gateway apenas\ntransporta estas flags para `campanha:<id>`, sem expor qualquer campo da ficha na sala ampla."
    },
    "FichaCampanhaRemovidaDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId"
        ],
        "additionalProperties": false,
        "description": "Evento de tempo real: uma ficha saiu de uma campanha (voltou ao acervo solto ou foi movida para\noutra) — `campanhaId` é a campanha que ela **deixou**, a sala que recebe o evento. Payload\nmínimo de propósito (nenhum dado da ficha, nem o `fichaId` — fix-ficha-oculta-eventos-campanha:\na ficha que sai pode ser oculta ou criatura não revelada), então vale para qualquer tipo. O\ncliente refaz o GET autorizado e descobre no próprio recorte o que deixou de existir."
    },
    "FichaAcessosListarDto": {
        "type": "object",
        "properties": {
            "fichaId": {
                "type": "number"
            }
        },
        "required": [
            "fichaId"
        ],
        "additionalProperties": false,
        "description": "Entrada da listagem das concessões ativas de uma ficha — o `fichaId` vem do `@Param`, injetado\nno DTO pela controller. Só o dono ou o mestre listam (§14). A saída é sempre resumida\n(`FichaAcessoResumoDto`)."
    },
    "FichaAcessoResumoDto": {
        "type": "object",
        "properties": {
            "usuarioId": {
                "type": "number"
            },
            "nome": {
                "type": "string"
            }
        },
        "required": [
            "usuarioId",
            "nome"
        ],
        "additionalProperties": false,
        "description": "Item de listagem das concessões — o membro que recebeu acesso de visualização (`usuarioId` +\n`nome`, lido de `usuario`). Recorte enxuto, para a UI de gestão de acessos (m3-07)."
    },
    "FichaInventarioItemPegarDto": {
        "type": "object",
        "properties": {
            "fichaId": {
                "type": "number"
            },
            "campanhaItemId": {
                "type": "string"
            },
            "quantidade": {
                "type": "number"
            }
        },
        "required": [
            "fichaId",
            "campanhaItemId"
        ],
        "additionalProperties": false,
        "description": "Entrada de \"pegar\" um item do inventário de esquadrão pra própria ficha — o `fichaId` vem do\n`@Param`. `campanhaItemId` é o `id` estável do item no inventário de esquadrão (sempre presente\n— gerado no `POST /campanha/:id/inventario/item`). Sem `quantidade`, transfere o item inteiro."
    },
    "FichaInventarioItemMandarParaBaseDto": {
        "type": "object",
        "properties": {
            "fichaId": {
                "type": "number"
            },
            "indice": {
                "type": "number"
            },
            "quantidade": {
                "type": "number"
            }
        },
        "required": [
            "fichaId",
            "indice"
        ],
        "additionalProperties": false,
        "description": "Entrada de \"mandar pra base\" um item do inventário da ficha — o `fichaId` vem do `@Param`.\n`indice` é a posição do item em `ficha.dados.inventario.itens` **no momento da leitura desta\nrequisição** (mesmo endereçamento por posição que `ficha-inventario.component.ts` já usa no\nfrontend — `CarrinhoItemDto.id` só existe em containers de sub-inventário, m3-44, não em\nitens comuns). Sem `quantidade`, transfere o item inteiro. Bloqueado se o item estiver\n`equipado: true`."
    },
    "FichaVitalidadeAlterarDto": {
        "type": "object",
        "properties": {
            "vidaAtual": {
                "type": "number"
            },
            "energiaAtual": {
                "type": "number"
            }
        },
        "additionalProperties": false,
        "description": "Entrada da alteração pontual de Vida/Energia pelos cards da campanha."
    },
    "FichaResumoMotorMontarDto": {
        "type": "object",
        "properties": {
            "tipo": {
                "type": "string",
                "enum": [
                    "JOGADOR",
                    "CRIATURA",
                    "NPC"
                ]
            },
            "nome": {
                "type": "string"
            },
            "dados": {
                "oneOf": [
                    {
                        "$ref": "#/components/schemas/FichaJogadorDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/FichaCriaturaDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/FichaNpcDadosDto"
                    }
                ]
            }
        },
        "required": [
            "tipo",
            "nome",
            "dados"
        ],
        "additionalProperties": false,
        "description": "Entrada do resumo que todo motor de regras sabe montar (`Motor.resumirFicha`, m12-05)."
    },
    "AgenteEmJogoMotorDto": {
        "type": "object",
        "properties": {
            "nivel": {
                "type": "number"
            },
            "vidaAtual": {
                "type": "number"
            },
            "vidaMaxima": {
                "type": "number"
            },
            "energiaAtual": {
                "type": "number"
            },
            "energiaMaxima": {
                "type": "number"
            },
            "defesa": {
                "type": "number"
            },
            "esquiva": {
                "type": "number"
            },
            "bloqueio": {
                "type": "number"
            },
            "destreza": {
                "type": "number"
            },
            "dadoExtraIniciativa": {
                "type": "number",
                "description": "Dados de Iniciativa além dos da Destreza."
            },
            "iniciativaBonus": {
                "type": "number",
                "description": "Valor fixo somado ao resultado da Iniciativa."
            },
            "morrendo": {
                "type": "boolean"
            },
            "machucado": {
                "type": "boolean"
            },
            "inconsciente": {
                "type": "boolean"
            },
            "sobrecarregado": {
                "type": "boolean"
            },
            "classe": {
                "type": "string",
                "enum": [
                    "COMBATENTE",
                    "ESPECIALISTA",
                    "SUPORTE",
                    "EXPERIMENTO_BESTIAL",
                    "EXPERIMENTO_ARTIFICIAL",
                    "EXPERIMENTO_HIBRIDO",
                    "CIVIL"
                ],
                "description": "O que as listas mostram e não é conta."
            },
            "arquetipo": {
                "type": "string",
                "enum": [
                    "LUTADOR",
                    "MERCENARIO",
                    "VANGUARDA",
                    "ENGENHEIRO",
                    "ASSASSINO",
                    "ACADEMICO",
                    "PARAMEDICO",
                    "DIPLOMATA",
                    "COMANDANTE"
                ]
            },
            "prestigio": {
                "type": "number"
            },
            "personalidade": {
                "type": "string"
            },
            "origemNome": {
                "type": "string"
            }
        },
        "required": [
            "nivel",
            "vidaAtual",
            "vidaMaxima",
            "energiaAtual",
            "energiaMaxima",
            "defesa",
            "esquiva",
            "bloqueio",
            "destreza",
            "dadoExtraIniciativa",
            "iniciativaBonus",
            "morrendo",
            "machucado",
            "inconsciente",
            "sobrecarregado",
            "classe",
            "arquetipo",
            "prestigio",
            "personalidade",
            "origemNome"
        ],
        "additionalProperties": false,
        "description": "O agente como as listas e o combate o mostram, já com a conta inteira feita pelo motor\n(`Motor.resumirAgenteEmJogo`, m13-03)."
    },
    "FichaResumoMotorDto": {
        "type": "object",
        "properties": {
            "nome": {
                "type": "string"
            },
            "nivel": {
                "type": "number",
                "description": "`null` na criatura, que tem Nível de Ameaça no lugar."
            },
            "vidaAtual": {
                "type": "number"
            },
            "vidaMaxima": {
                "type": "number"
            },
            "energiaAtual": {
                "type": "number",
                "description": "`null` na criatura, que não tem Energia."
            },
            "energiaMaxima": {
                "type": "number"
            },
            "defesa": {
                "type": "number",
                "description": "`null` em agente Civil, que não tem Defesa."
            }
        },
        "required": [
            "nome",
            "nivel",
            "vidaAtual",
            "vidaMaxima",
            "energiaAtual",
            "energiaMaxima",
            "defesa"
        ],
        "additionalProperties": false,
        "description": "O que toda ficha informa, em qualquer versão das regras. Os máximos e a Defesa já trazem os bônus\nde equipamento e porte, como a lista e o combate mostram."
    },
    "FichaRolagemIdentidadeAvaliarDto": {
        "type": "object",
        "properties": {
            "fichaId": {
                "type": "number"
            },
            "usuarioId": {
                "type": "number"
            }
        },
        "required": [
            "fichaId",
            "usuarioId"
        ],
        "additionalProperties": false,
        "description": "Avalia a reserva da identidade de rolagem segundo o estado atual da ficha."
    },
    "FichaAlvoListarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "usuarioAlvoId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId",
            "usuarioAlvoId"
        ],
        "additionalProperties": false,
        "description": "As fichas que um jogador da campanha enxerga, pedidas por quem monta a tela dele."
    },
    "FichaMembroListarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "membro": {
                "type": "object",
                "additionalProperties": true
            }
        },
        "required": [
            "campanhaId",
            "membro"
        ],
        "additionalProperties": false,
        "description": "As fichas que o papel de um membro enxerga na campanha."
    },
    "FichaMembroAlvoConferirDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "usuarioId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId",
            "usuarioId"
        ],
        "additionalProperties": false,
        "description": "Quem precisa ser membro, não espectador. `campanhaId` nulo é ficha solta: ninguém qualifica."
    },
    "FichaMestreAlvoConferirDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "usuarioId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId",
            "usuarioId"
        ],
        "additionalProperties": false,
        "description": "Quem precisa ser mestre da campanha."
    },
    "FichaMestreConferirDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId"
        ],
        "additionalProperties": false,
        "description": "Quem cria ameaça: mestre desta campanha ou, sem campanha, de alguma."
    },
    "FichaInventarioTransferenciaGravarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "dados": {
                "$ref": "#/components/schemas/FichaJogadorDadosDto"
            },
            "campanhaId": {
                "type": "number"
            },
            "itens": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/CampanhaInventarioItemDto"
                }
            }
        },
        "required": [
            "id",
            "dados",
            "campanhaId",
            "itens"
        ],
        "additionalProperties": false,
        "description": "As duas gravações de uma transferência de item entre a ficha e o inventário de esquadrão."
    },
    "FichaEntradaCampanhaAvisarDto": {
        "type": "object",
        "properties": {
            "ficha": {
                "$ref": "#/components/schemas/FichaCriadaDto"
            },
            "tipo": {
                "type": "string",
                "enum": [
                    "JOGADOR",
                    "CRIATURA",
                    "NPC"
                ]
            },
            "oculta": {
                "type": "boolean"
            }
        },
        "required": [
            "ficha",
            "tipo",
            "oculta"
        ],
        "additionalProperties": false,
        "description": "A ficha que acabou de entrar numa campanha, com o que decide quem é avisado."
    },
    "FichaRecortesEmitirDto": {
        "type": "object",
        "properties": {
            "anterior": {
                "$ref": "#/components/schemas/FichaRecuperadaDto"
            },
            "posterior": {
                "$ref": "#/components/schemas/FichaRecuperadaDto"
            },
            "tipoForcado": {
                "type": "string",
                "enum": [
                    "JOGADOR",
                    "CRIATURA",
                    "NPC"
                ]
            }
        },
        "required": [
            "anterior",
            "posterior"
        ],
        "additionalProperties": false,
        "description": "A ficha antes e depois de uma mudança, para avisar só as listas que mudaram."
    },
    "FichaVisibilidadeAvaliarDto": {
        "type": "object",
        "properties": {
            "ficha": {
                "$ref": "#/components/schemas/FichaRecuperadaDto"
            },
            "usuarioId": {
                "type": "number"
            }
        },
        "required": [
            "ficha",
            "usuarioId"
        ],
        "additionalProperties": false,
        "description": "Se um usuário enxerga a ficha, e como."
    },
    "FichaAcessoMotorConferirDto": {
        "type": "object",
        "properties": {
            "ficha": {
                "$ref": "#/components/schemas/FichaRecuperadaDto"
            },
            "usuarioId": {
                "type": "number"
            }
        },
        "required": [
            "ficha",
            "usuarioId"
        ],
        "additionalProperties": false,
        "description": "A trava da versão das regras para um usuário sobre uma ficha."
    },
    "FichaMestreOriginalConferirDto": {
        "type": "object",
        "properties": {
            "ficha": {
                "$ref": "#/components/schemas/FichaRecuperadaDto"
            },
            "usuarioId": {
                "type": "number"
            }
        },
        "required": [
            "ficha",
            "usuarioId"
        ],
        "additionalProperties": false,
        "description": "Se o usuário é o mestre da campanha onde está a ficha de que esta é cópia."
    },
    "FichaComPermissaoRecuperadaDto": {
        "type": "object",
        "properties": {
            "ficha": {
                "$ref": "#/components/schemas/FichaRecuperadaDto"
            },
            "podeEditar": {
                "type": "boolean"
            }
        },
        "required": [
            "ficha",
            "podeEditar"
        ],
        "additionalProperties": false,
        "description": "A ficha com o que quem pediu pode fazer nela."
    },
    "FichaAtributosDto": {
        "type": "object",
        "properties": {
            "destreza": {
                "type": "number"
            },
            "forca": {
                "type": "number"
            },
            "luta": {
                "type": "number"
            },
            "pontaria": {
                "type": "number"
            },
            "vigor": {
                "type": "number"
            },
            "intelecto": {
                "type": "number"
            },
            "medicina": {
                "type": "number"
            },
            "sentidos": {
                "type": "number"
            },
            "social": {
                "type": "number"
            },
            "vontade": {
                "type": "number"
            }
        },
        "required": [
            "destreza",
            "forca",
            "luta",
            "pontaria",
            "vigor",
            "intelecto",
            "medicina",
            "sentidos",
            "social",
            "vontade"
        ],
        "additionalProperties": false,
        "description": "Os dez atributos de um agente (`docs/core/sistema-v4.1.3.md` — \"Atributos\").\nO documento agrupa cinco como Físicos (Destreza, Força, Luta, Pontaria, Vigor)\ne cinco como Mentais (Intelecto, Medicina, Sentidos, Social, Vontade), mas isso\né só um agrupamento de leitura — todos moram no mesmo bloco.\n\n\"Sentidos\" é um atributo (não um campo à parte): a Área de Percepção é derivada\ndele (`5 + Sentidos × 5`) e não é guardada. Cada atributo inicia com 1 ponto\nbase; na criação distribuem-se 4 pontos (máx. 3 num único atributo, 2 nos\ndemais), teto por atributo que sobe para 6 após finalizar a ficha; a Maestria\n(única na ficha) leva um atributo além disso. Lesões podem reduzir atributos."
    },
    "FichaSequelaDto": {
        "type": "object",
        "properties": {
            "nome": {
                "type": "string"
            },
            "descricao": {
                "type": "string"
            }
        },
        "required": [
            "nome"
        ],
        "additionalProperties": false,
        "description": "Uma sequela: instabilidade mental **temporária** (`sistema-v4.1.3.md` —\n\"Saúde\" > Sanidade). Ganha ao falhar num teste de Vontade; removida ao voltar à\nbase ou num descanso longo e confortável. O limite (Vontade) e os efeitos\nmecânicos são domínio de `shared/regras`; aqui guarda-se só a entrada nomeada."
    },
    "FichaTraumaDto": {
        "type": "object",
        "properties": {
            "nome": {
                "type": "string"
            },
            "descricao": {
                "type": "string"
            },
            "tratado": {
                "type": "boolean",
                "description": "`true` se já recebeu tratamento (penalidade reduzida). O trauma permanece na ficha."
            }
        },
        "required": [
            "nome",
            "tratado"
        ],
        "additionalProperties": false,
        "description": "Um trauma: versão **permanente** de uma sequela (`sistema-v4.1.3.md` — Sanidade).\nNão é removível, apenas **tratável** (o tratamento reduz a penalidade, não some\ncom o trauma) — daí `tratado`. O limite de traumas não-tratados (Vontade + 1;\nExperimentos Vontade − 1) é validado por `shared/regras`."
    },
    "FichaFragmentoConsumidoDto": {
        "type": "object",
        "properties": {
            "modulo": {
                "type": "string",
                "enum": [
                    "I",
                    "II",
                    "III",
                    "IV",
                    "V"
                ]
            },
            "bonusEscolhido": {
                "type": "string",
                "description": "Bônus \"Consumido\" escolhido, já formatado (ex.: \"+3 em Defesa\"). Só exibição — não é regra."
            },
            "opcao": {
                "type": "object",
                "additionalProperties": true,
                "description": "Opção estruturada escolhida — entrada de `reverterBonusConsumoFragmento` ao remover o registro."
            },
            "atributoEscolhido": {
                "type": "string",
                "enum": [
                    "destreza",
                    "forca",
                    "luta",
                    "pontaria",
                    "vigor",
                    "intelecto",
                    "medicina",
                    "sentidos",
                    "social",
                    "vontade"
                ],
                "description": "Atributo-alvo quando `opcao.tipo === 'TESTE'`; `null` nos demais tipos."
            },
            "deltaEnergiaMaxima": {
                "type": "number",
                "description": "Delta de Energia Máxima que o consumo aplicou (pode ser negativo) — subtraído ao reverter."
            },
            "item": {
                "type": "object",
                "additionalProperties": true,
                "description": "Snapshot do item de fragmento removido do inventário ao consumir — devolvido ao reverter."
            }
        },
        "required": [
            "modulo",
            "bonusEscolhido",
            "opcao",
            "atributoEscolhido",
            "deltaEnergiaMaxima",
            "item"
        ],
        "additionalProperties": false,
        "description": "Registro de um Fragmento Potencializador **consumido** (`sistema-v4.1.3.md` — \"⬦ Consumo de\nFragmentos\"; m3-64). A sequela \"Rejeição Biológica\" carrega o mesmo texto na `descricao`, mas só é\ngerada quando o jogador **não** evita o Preço de Sanidade com o teste de Vontade. Este registro é\nincondicional: existe sempre que um fragmento é consumido, independente da sequela.\n\nGuarda também o suficiente para **reverter** o consumo (m3-64, correção — \"remover um fragmento\nconsumido\"): o bônus estruturado (`opcao`/`atributoEscolhido`, entrada de\n`reverterBonusConsumoFragmento`), o delta de Energia Máxima que o consumo aplicou\n(`custoAquisicao - energiaMaximaExtra` do Preço de Sanidade) e o próprio item removido do\ninventário, para devolvê-lo. Sem isso o registro seria só um texto de exibição, incapaz de desfazer\no que descreve."
    },
    "FichaLesaoDto": {
        "type": "object",
        "properties": {
            "atributo": {
                "type": "string",
                "enum": [
                    "destreza",
                    "forca",
                    "luta",
                    "pontaria",
                    "vigor",
                    "intelecto",
                    "medicina",
                    "sentidos",
                    "social",
                    "vontade"
                ],
                "description": "Atributo afetado — uma das chaves de `FichaAtributosDto`."
            },
            "pontos": {
                "type": "number",
                "description": "Pontos de atributo removidos por esta lesão (LEVE 1 / GRAVE 3 / MORTAL 5 na origem; reduzível por tratamento)."
            },
            "severidade": {
                "type": "string",
                "enum": [
                    "LEVE",
                    "GRAVE",
                    "MORTAL"
                ]
            },
            "permanente": {
                "type": "boolean",
                "description": "`true` quando a lesão se tornou irreversível (afeta todo cálculo que usa o atributo)."
            },
            "descricao": {
                "type": "string",
                "description": "Descrição livre da lesão (o quê/como) — opcional, só exibição."
            }
        },
        "required": [
            "atributo",
            "pontos",
            "severidade",
            "permanente"
        ],
        "additionalProperties": false,
        "description": "Uma lesão física (`sistema-v4.1.3.md` — \"Lesões\"): remove pontos de um atributo\nconforme a severidade. Guarda-se qual atributo foi afetado, quantos pontos\nrestam removidos (pode ser reduzido por tratamento/reabilitação) e se já se\ntornou permanente (após entrar em \"Morrendo\" o suficiente enquanto lesionado)."
    },
    "FichaHabilidadeDto": {
        "type": "object",
        "properties": {
            "nome": {
                "type": "string"
            },
            "categoria": {
                "type": "string",
                "enum": [
                    "GERAL",
                    "GERAL_MELHORADA",
                    "CLASSE",
                    "ARQUETIPO",
                    "SUBCLASSE",
                    "OUTRA_CLASSE",
                    "PERSONALIDADE",
                    "ESPECIALIDADE",
                    "CIVIL",
                    "UNICA"
                ]
            },
            "custoEnergia": {
                "type": "number",
                "description": "Custo em Energia (a notação `[N E]` do documento). `0` para habilidades\ngratuitas (`[0 E]`); `null` para custo variável (`[X E]`)."
            },
            "descricao": {
                "type": "string"
            },
            "origem": {
                "type": "string",
                "enum": [
                    "COMBATENTE",
                    "ESPECIALISTA",
                    "SUPORTE",
                    "EXPERIMENTO_BESTIAL",
                    "EXPERIMENTO_ARTIFICIAL",
                    "EXPERIMENTO_HIBRIDO",
                    "CIVIL",
                    "LUTADOR",
                    "MERCENARIO",
                    "VANGUARDA",
                    "ENGENHEIRO",
                    "ASSASSINO",
                    "ACADEMICO",
                    "PARAMEDICO",
                    "DIPLOMATA",
                    "COMANDANTE"
                ],
                "description": "Classe/arquétipo/subclasse **de origem** quando a habilidade veio do catálogo do\nsistema (para o chip nomear a fonte — \"Classe - Especialista\" quando é de outra classe).\nIndefinida em habilidades personalizadas e nas Gerais. Retrocompatível: fichas antigas\nsem o campo exibem só o rótulo da categoria."
            }
        },
        "required": [
            "nome",
            "categoria",
            "custoEnergia",
            "descricao"
        ],
        "additionalProperties": false,
        "description": "Uma habilidade da ficha (`sistema-v4.1.3.md` — \"Habilidades\"). Sem catálogo\ntipado de habilidades no `shared/regras` (diferente de compras), a ficha guarda\na habilidade de forma desnormalizada: nome, custo de Energia, categoria de\norigem e o texto do efeito."
    },
    "FichaInventarioDto": {
        "type": "object",
        "properties": {
            "itens": {
                "type": "array",
                "items": {
                    "type": "object",
                    "additionalProperties": true
                }
            },
            "amplificadores": {
                "type": "array",
                "items": {
                    "type": "object",
                    "additionalProperties": true
                }
            }
        },
        "required": [
            "itens",
            "amplificadores"
        ],
        "additionalProperties": false,
        "description": "Inventário do agente — **reusa o formato do carrinho da calculadora M1**\n(entregável #2): itens (com suas modificações) + amplificadores acoplados, os\nmesmos contratos tipados de `shared/regras/compras` (`CarrinhoItemDto` já\ncarrega as `modificacoes`). Nenhum tipo duplicado; `regras/` continua zero-dep.\nO limite de inventário (`Força × 5`) e a validação de custo/peso/limites de\nmodificação por patente são domínio de `shared/regras`, não deste documento."
    },
    "FichaEstadoDto": {
        "type": "object",
        "properties": {
            "vidaAtual": {
                "type": "number",
                "description": "Vida corrente. **Pode exceder a máxima** (m3-10 — o mestre reflete eventos de campanha);\nzerá-la dispara \"Morrendo\"."
            },
            "energiaAtual": {
                "type": "number",
                "description": "Energia corrente. Pode **negativar** (o documento permite gastar além de 0) e **pode exceder a\nmáxima** (m3-10)."
            },
            "vidaMaxima": {
                "type": "number",
                "description": "Vida **máxima** — snapshot calculado por `shared/regras` **na criação** e depois **editável**\n(m3-10): o motor não a recalcula automaticamente. **Opcional** por retrocompatibilidade — quando\nausente (fichas anteriores a m3-10), cai no derivado `calcularVida(classe, nível, vigor)`. Subir\nde nível **soma** o delta de progressão a este valor stored (não recalcula do zero)."
            },
            "energiaMaxima": {
                "type": "number",
                "description": "Energia **máxima** — mesmo modelo de `vidaMaxima` (snapshot na criação, depois editável; m3-10)."
            },
            "sequelas": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/FichaSequelaDto"
                }
            },
            "traumas": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/FichaTraumaDto"
                }
            },
            "lesoes": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/FichaLesaoDto"
                }
            },
            "morrendo": {
                "type": "boolean",
                "description": "Condição **Morrendo** (`sistema-v4.1.3.md` — \"Condições\": teste de Vigor a cada turno, DT\ncrescente; falhar mata). Alternada **manualmente** pelo dono/mestre — não é recalculada\nautomaticamente a partir de `vidaAtual` (mesma filosofia de m3-10: o estado narrativo é\nrefletido por quem joga, não travado pelo motor). Opcional por retrocompatibilidade —\nausente equivale a `false`."
            },
            "machucado": {
                "type": "boolean",
                "description": "Condição **Machucado** (`sistema-v4.1.3.md` — \"Condições\": resultado de um golpe que\nremoveu metade da vida; só sai ao recuperar 100%). Alternada manualmente, mesmo modelo de\n`morrendo`."
            },
            "inconsciente": {
                "type": "boolean",
                "description": "Condição **Inconsciente** (`sistema-v4.1.3.md` — \"Condições\": impossibilitado de agir ou\nreagir, também Vulnerável). Alternada manualmente, mesmo modelo de `morrendo`."
            }
        },
        "required": [
            "vidaAtual",
            "energiaAtual",
            "sequelas",
            "traumas",
            "lesoes"
        ],
        "additionalProperties": false,
        "description": "Estado mutável de saúde do agente durante o jogo (`sistema-v4.1.3.md` —\n\"Saúde\"). Vida e Energia atuais são valores correntes (os máximos são\nderivados). A Sanidade não é uma barra: materializa-se nas listas de sequelas\n(temporárias) e traumas (permanentes). As lesões físicas removem atributos."
    },
    "FichaDerivadosDto": {
        "type": "object",
        "properties": {
            "defesa": {
                "type": "number"
            },
            "esquiva": {
                "type": "number"
            },
            "bloqueio": {
                "type": "number"
            },
            "contraAtaque": {
                "type": "number",
                "description": "Contra-Ataque — calculado por `calcularContraAtaque` (`shared/regras/agente/defesa`) a\npartir da variante da habilidade \"Contra-Ataque\" em `dados.habilidades`; ausente quando a\nficha não tem a habilidade. Editável no próprio lugar como override manual (m3-10, mesmo\nmecanismo de Defesa/Esquiva/Bloqueio) — o valor digitado vence o calculado."
            },
            "deslocamento": {
                "type": "number"
            },
            "proficiencia": {
                "type": "number"
            },
            "danoCorpoACorpo": {
                "type": "string",
                "description": "Dano de Corpo a Corpo em notação de dados (ex.: `\"1d6+3\"`) — `calcularDanoCorpo`."
            },
            "danoFurtivo": {
                "type": "string",
                "description": "Dano Furtivo em notação de dados; `undefined` na classe que não o possui."
            },
            "percepcao": {
                "type": "number"
            },
            "inventarioMaximo": {
                "type": "number"
            },
            "habilidadesPorTurno": {
                "type": "number"
            },
            "resistencias": {
                "type": "object",
                "additionalProperties": true,
                "description": "Base **manual** de resistência por tipo de dano (ajuste pós-m3-36) — complementada pela soma do\nequipamento (itens equipados + Fragmento aplicado + amplificadores `Resistente`/`Defesa`,\n`shared/regras/agente/resistencia` `montarResistencias`). Ausente/tipo ausente = 0 manual;\na aba Combate sempre mostra os cinco tipos, mesmo em 0."
            }
        },
        "additionalProperties": false,
        "description": "Bloco de **derivados persistidos** (m3-10 — \"nada é exclusivamente calculado\"). São calculados\n**uma vez na criação** por `shared/regras` (`calcularDerivados`) e a partir daí **stored e\neditáveis**; o motor não os recalcula sobre as edições. Todos **opcionais**: ausentes (fichas\nanteriores a m3-10) caem no cálculo ao vivo como fallback. `undefined` numa stat que a classe não\npossui (ex.: Civil sem `defesa`/`proficiencia`/`danoFurtivo`). Vida/Energia máximas moram em\n`FichaEstadoDto` (mais perto de vida/energia atuais), não aqui."
    },
    "FichaRolagemPassoDto": {
        "type": "object",
        "properties": {
            "nome": {
                "type": "string"
            },
            "formula": {
                "type": "string",
                "description": "Fórmula do passo — expressão de dados completa (m3-29; ex.: `LUTd20kh1 + PROF`, `2d8 [Físico]`)."
            },
            "descricao": {
                "type": "string"
            },
            "habilidades": {
                "type": "array",
                "items": {
                    "type": "string"
                },
                "description": "Nomes das **habilidades** da ficha usadas **neste passo** (m3-22; efeitos aposentados em m3-31): ao\nrolá-lo, debita a **Energia** de cada ocorrência. A lista é um **multiconjunto** — o mesmo nome pode\nrepetir para aplicar a habilidade mais de uma vez (energia soma por ocorrência). As habilidades\n**não** alteram mais a fórmula: quem lê a descrição aplica o efeito na mão. Ausente = passo sem habilidade."
            },
            "critico": {
                "type": "boolean",
                "description": "`true` marca o passo como **critável** (m3-30): a UI oferece um botão \"Rolar crítico\" além do\n\"Rolar\", e o crítico **dobra** o dano (dados, fixos e atributos da fórmula), exceto valores de\nPatente/Nível (`PROF`/`NIV`), por decisão D4 de m3-30. No livro corrente,\n`sistema-v4.1.3.md` (\"Medicinais\"), essa exclusão é explícita na cura; a aplicação por\ncontexto de operação continua sob revisão, conforme `docs/context/CONTEXT.md` §7. Ausente = não."
            }
        },
        "required": [
            "nome",
            "formula"
        ],
        "additionalProperties": false,
        "description": "Um passo **seguinte** de um preset encadeado (m3-21): uma rolagem disparada após a primária\n(ex.: o dano depois do teste da arma, ou o dano crítico)."
    },
    "FichaRolagemDto": {
        "type": "object",
        "properties": {
            "nome": {
                "type": "string"
            },
            "formula": {
                "type": "string"
            },
            "descricao": {
                "type": "string"
            },
            "tipo": {
                "type": "string",
                "enum": [
                    "SIMPLES",
                    "ENCADEADO"
                ],
                "description": "`SIMPLES` (uma rolagem) ou `ENCADEADO` (primária + `seguintes`). Ausente = `SIMPLES`."
            },
            "seguintes": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/FichaRolagemPassoDto"
                },
                "description": "Passos disparados após a primária, na ordem (m3-21)."
            },
            "habilidades": {
                "type": "array",
                "items": {
                    "type": "string"
                },
                "description": "Nomes das **habilidades** da ficha usadas no **passo primário** (m3-21; por-passo em m3-22): ao\nrolá-lo, debita a Energia de cada ocorrência (multiconjunto — repetir o nome aplica a habilidade\nmais de uma vez). **Não** altera a fórmula (efeitos aposentados em m3-31). Cada passo seguinte tem o\nseu próprio `habilidades` (`FichaRolagemPassoDto`)."
            },
            "critico": {
                "type": "boolean",
                "description": "`true` marca o **passo primário** como critável (m3-30) — ver `FichaRolagemPassoDto.critico`. Ausente = não."
            }
        },
        "required": [
            "nome",
            "formula"
        ],
        "additionalProperties": false,
        "description": "Preset de rolagem de dados salvo na ficha (m3-15; estendido em m3-21). Atalho nomeado para uma\nfórmula (ex.: `1d20+LUT`); o motor de avaliação vive em `shared/regras/rolagem` (m3-15 —\n`regras/dados` já é a pasta de dados/tabelas de jogo, por isso o motor mora em `regras/rolagem`).\n\nA fórmula é uma expressão de dados completa (m3-29) — não há mais \"modo\"; um teste é `LUTd20kh1 + PROF`.\nPresets legados (`modo:'TESTE'`) migram na carga via `normalizarPresetLegado` (`shared/regras/rolagem`)."
    },
    "FichaFormacaoDto": {
        "type": "object",
        "properties": {
            "bonus": {
                "type": "string",
                "enum": [
                    "COMBATE_DADO_CATEGORIA_ARMA",
                    "COMBATE_ESQUIVA_OU_BLOQUEIO",
                    "COMBATE_DANO_CORPO",
                    "COMBATE_RESISTENCIA_TIPO_DANO",
                    "COMBATE_DANO_FURTIVO_DADO",
                    "MOVIMENTO_DESLOCAMENTO",
                    "MOVIMENTO_DADO_CORRIDA",
                    "PERICIA_DADO_ATRIBUTO",
                    "PERICIA_BONUS_ATRIBUTO",
                    "PERICIA_DADO_ATRIBUTO_CONDICAO",
                    "PERICIA_DADO_INICIATIVA",
                    "EQUIPAMENTO_DADO_ITENS_MEDICINAIS",
                    "EQUIPAMENTO_BONUS_ITENS_MEDICINAIS",
                    "EQUIPAMENTO_DADO_EFEITO_ITENS_MEDICINAIS",
                    "EQUIPAMENTO_DADO_ITENS_OPERACIONAIS",
                    "EQUIPAMENTO_BONUS_ITENS_OPERACIONAIS",
                    "EQUIPAMENTO_DADO_EFEITO_ITENS_OPERACIONAIS",
                    "EQUIPAMENTO_TURNO_EXTRA_STATUS",
                    "LOGISTICA_INVENTARIO_MAXIMO",
                    "LOGISTICA_SOBRECARGA",
                    "LOGISTICA_DT_REPARO"
                ]
            },
            "parametro": {
                "type": "string"
            },
            "texto": {
                "type": "string"
            }
        },
        "required": [
            "bonus",
            "parametro",
            "texto"
        ],
        "additionalProperties": false,
        "description": "Uma linha de bônus de **Formação** já aplicada a um personagem (`docs/core/sistema-v4.1.3.md` —\n\"⬦ Formação\"). `bonus: null` **não é lacuna, é o escape do documento**: *\"A lista apresentada não é\ndefinitiva. Bônus adicionais podem ser autorizados pelo Mestre.\"* — nesse caso só o `texto` livre\nexiste. Quando `bonus` aponta para uma linha de `FormacaoBonusEnum`, `parametro` guarda a escolha\nlivre que a linha exige (ex.: \"Vigor\", \"Armas de Fogo\", \"Químico\", \"Esquiva\") — `null` quando a\nlinha não exige parâmetro. `texto` é sempre a fonte de exibição, independente do tipo do bônus."
    },
    "FichaEspecialidadeDto": {
        "type": "object",
        "properties": {
            "gatilho": {
                "type": "string"
            },
            "efeito": {
                "type": "string"
            }
        },
        "required": [
            "gatilho",
            "efeito"
        ],
        "additionalProperties": false,
        "description": "A **Especialidade** de um agente (`docs/core/sistema-v4.1.3.md` — \"⬦ Especialidade\"): um único\nbônus com gatilho circunstancial, sem custo de Energia. `efeito` não acumula com outras opções\n(regra do documento). Texto livre — descreve o bônus específico (ex.: \"+1 dado em testes de\nFurtividade\"), não um catálogo fechado; o Mestre é o árbitro do teto de poder (mesmo espírito do\nescape \"autorizado pelo Mestre\" que `FichaFormacaoDto.bonus: null` já usa)."
    },
    "FichaOrigemDto": {
        "type": "object",
        "properties": {
            "nome": {
                "type": "string"
            },
            "descricao": {
                "type": "string"
            },
            "formacao": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/FichaFormacaoDto"
                }
            },
            "especialidade": {
                "$ref": "#/components/schemas/FichaEspecialidadeDto"
            },
            "saberDeCampo": {
                "type": "string"
            }
        },
        "required": [
            "nome",
            "descricao",
            "formacao",
            "especialidade",
            "saberDeCampo"
        ],
        "additionalProperties": false,
        "description": "A **Origem** de um agente (`docs/core/sistema-v4.1.3.md` — \"⬦ Origem\"): passado profissional antes\nda Fundação SCP, composto por Formação (exatamente 2 bônus), Especialidade e Saber de Campo.\n**Imutável após definida** (regra do documento) — a trava de imutabilidade é validada no backend\n(m3-24), não aqui."
    },
    "FichaPersonalidadeEstagioDto": {
        "type": "object",
        "properties": {
            "descricao": {
                "type": "string"
            },
            "custoEnergia": {
                "type": "number"
            }
        },
        "required": [
            "descricao",
            "custoEnergia"
        ],
        "additionalProperties": false,
        "description": "Texto/custo de um estágio da Habilidade de Personalidade — Base ou uma Fortificação (1ª/2ª,\nobtidas nos níveis 7 e 14; `docs/core/sistema-v4.1.3.md` — \"Identidade\" e \"Fortificação de\nTraços\"; m3-78). Sem campo de nome: o nome de qualquer estágio é sempre a palavra de\npersonalidade (`FichaIdentidadeDto.personalidade`), sufixada pelo rótulo do estágio nas\nFortificações (`materializarHabilidadePersonalidade`, `shared/regras/identidade`) — nunca um\ntexto livre à parte."
    },
    "FichaPersonalidadeHabilidadeDto": {
        "type": "object",
        "properties": {
            "ativa": {
                "type": "string",
                "enum": [
                    "BASE",
                    "FORTIFICACAO_1",
                    "FORTIFICACAO_2"
                ]
            },
            "base": {
                "$ref": "#/components/schemas/FichaPersonalidadeEstagioDto"
            },
            "fortificacao1": {
                "$ref": "#/components/schemas/FichaPersonalidadeEstagioDto"
            },
            "fortificacao2": {
                "$ref": "#/components/schemas/FichaPersonalidadeEstagioDto"
            }
        },
        "required": [
            "ativa",
            "base",
            "fortificacao1",
            "fortificacao2"
        ],
        "additionalProperties": false,
        "description": "Os 3 estágios da Habilidade de Personalidade (Base, 1ª e 2ª Fortificação; m3-78) e qual deles\nestá **ativo** — o único materializado em `dados.habilidades` (`materializarHabilidadePersonalidade`,\n`shared/regras/identidade`). Um estágio `null` significa que ele nunca foi preenchido, nem pelo\nguia de criação nem pela ficha."
    },
    "FichaIdentidadeDto": {
        "type": "object",
        "properties": {
            "personalidade": {
                "type": "string"
            },
            "origem": {
                "$ref": "#/components/schemas/FichaOrigemDto"
            },
            "habilidade": {
                "$ref": "#/components/schemas/FichaPersonalidadeHabilidadeDto",
                "description": "Os 3 estágios da Habilidade de Personalidade e qual está ativo (m3-78) — ver\n`FichaPersonalidadeHabilidadeDto`. Opcional: ausente em fichas anteriores a esta task; nesse\ncaso a ficha trata como sem nenhum estágio preenchido (retrocompatibilidade tolerante no\nfrontend a partir de um item legado solto em `habilidades[]`, se existir)."
            }
        },
        "required": [
            "personalidade",
            "origem"
        ],
        "additionalProperties": false,
        "description": "A **Identidade** de um agente (`docs/core/sistema-v4.1.3.md` — \"⬡ Identidade\"): Personalidade\n(uma única palavra, um adjetivo — a habilidade correspondente vive em `habilidades[]` com\n`categoria: HabilidadeCategoriaEnum.PERSONALIDADE`) e Origem. **Imutável após definida** (regra do\ndocumento) — validado no backend (m3-24). Opcional — fichas anteriores a esta task (m3-23) não têm."
    },
    "FichaJogadorDadosDto": {
        "type": "object",
        "properties": {
            "classe": {
                "type": "string",
                "enum": [
                    "COMBATENTE",
                    "ESPECIALISTA",
                    "SUPORTE",
                    "EXPERIMENTO_BESTIAL",
                    "EXPERIMENTO_ARTIFICIAL",
                    "EXPERIMENTO_HIBRIDO",
                    "CIVIL"
                ],
                "description": "Classe do agente. `ClasseEnum` já codifica o eixo inteiro: as três classes\nbase (`COMBATENTE`/`ESPECIALISTA`/`SUPORTE`), as três subclasses Experimento\n(`EXPERIMENTO_BESTIAL`/`_ARTIFICIAL`/`_HIBRIDO`) e o registro `CIVIL`. Por\nisso **não há campo `subclasse` à parte** — reusa o enum existente (proibição\n#21). Um Civil não tem classe base jogável, mas o valor `CIVIL` o representa."
            },
            "arquetipo": {
                "type": "string",
                "enum": [
                    "LUTADOR",
                    "MERCENARIO",
                    "VANGUARDA",
                    "ENGENHEIRO",
                    "ASSASSINO",
                    "ACADEMICO",
                    "PARAMEDICO",
                    "DIPLOMATA",
                    "COMANDANTE"
                ],
                "description": "Arquétipo escolhido — presente **só** quando `classe` é uma das três classes\nbase. `null` quando o agente tomou uma subclasse (Experimento) ou é `CIVIL`,\npois nesses casos não há arquétipo (a subclasse ocupa o lugar do arquétipo)."
            },
            "nivel": {
                "type": "number",
                "description": "Nível do agente. Faixa 0–20 inteiro (o documento veda ultrapassar 20; todos iniciam em 0)."
            },
            "prestigio": {
                "type": "number",
                "description": "Prestígio do agente — determina a Patente (derivada, não guardada). Inteiro;\n**pode ser negativo** (Experimentos iniciam com −1 no nível 0). Sem teto fixo."
            },
            "atributos": {
                "$ref": "#/components/schemas/FichaAtributosDto"
            },
            "maestria": {
                "type": "string",
                "enum": [
                    "destreza",
                    "forca",
                    "luta",
                    "pontaria",
                    "vigor",
                    "intelecto",
                    "medicina",
                    "sentidos",
                    "social",
                    "vontade"
                ],
                "description": "Atributo que carrega a **Maestria** (o ápice único da ficha), ou `null` (m3-10). Segue\n`sistema-v4.1.3.md` (\"⬥ Maestrias\"): **única na ficha** (por isso um só campo, não um por\natributo) e só marcável em atributo com **6+ pontos** (`shared/regras/agente`\n`maestriaAtingivel`). A ficha guarda apenas **qual** atributo tem a Maestria; o bônus permanente\n(distinto por atributo, tabela do documento) é exibição derivada, não persistido."
            },
            "identidade": {
                "$ref": "#/components/schemas/FichaIdentidadeDto",
                "description": "Personalidade e Origem (m3-23). **Opcional** — ausente em fichas anteriores a esta task\n(fallback: sem Identidade definida). Ver `FichaIdentidadeDto`."
            },
            "estado": {
                "$ref": "#/components/schemas/FichaEstadoDto"
            },
            "derivados": {
                "$ref": "#/components/schemas/FichaDerivadosDto",
                "description": "Derivados persistidos (m3-10). **Opcional** por retrocompatibilidade — ausente em fichas\nanteriores; uma ficha salva por m3-10 grava o snapshot. Ver `FichaDerivadosDto`."
            },
            "habilidades": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/FichaHabilidadeDto"
                }
            },
            "inventario": {
                "$ref": "#/components/schemas/FichaInventarioDto"
            },
            "rolagens": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/FichaRolagemDto"
                },
                "description": "Presets de rolagem de dados salvos na ficha (m3-15). Opcional; ausente = sem presets."
            },
            "combos": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/FichaComboDto"
                },
                "description": "Combos (m3-37) — sequências de rolagens que o jogador monta e executa passo a passo, cada passo\nreferenciando um preset de `rolagens`. Opcional; ausente = sem combos."
            },
            "fragmentosConsumidos": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/FichaFragmentoConsumidoDto"
                },
                "description": "Histórico de Fragmentos Potencializador **consumidos** (m3-64) — registro permanente, na aba\nExtras, que não depende da sequela \"Rejeição Biológica\" (evitável com Vontade). Mais recente\nprimeiro. Opcional; ausente = nenhum fragmento consumido ainda."
            },
            "anotacoes": {
                "type": "string",
                "description": "Anotações livres do jogador/mestre sobre a ficha — visíveis e editáveis só por **dono** e\n**mestre** (m3-51, mesmo tratamento de `historia`/m3-50); um visualizador só-acesso nunca as\nrecebe (o backend as omite em `FichaService.recuperarFicha` e no broadcast `ficha:alterada` —\n`omitirCamposPrivados`, `backend/src/modules/ficha/ficha-campos-privados.util.ts`). **Opcional**:\nausente para quem não pode vê-las (sempre presentes, mesmo vazias, para dono/mestre — a criação\ngrava `''` por padrão)."
            },
            "dinheiro": {
                "type": "number",
                "description": "Dinheiro atual do agente (m3-34). Nasce do dinheiro inicial (`1000 + 4D4 × 250`,\n`shared/regras/novo-agente` `rolarDinheiroInicial`) e é editável dali em diante (mesma\nliberdade de edição de m3-10 — sem piso/teto). **Opcional** por retrocompatibilidade —\nfichas anteriores a m3-34 não têm o campo; consumidores tratam a ausência como `0`. Salário\n**não** é persistido aqui — é derivado da Patente (`obterPatente(prestigio).salario`)."
            },
            "modificadoresTeste": {
                "type": "object",
                "additionalProperties": true,
                "description": "Modificadores temporários de teste por atributo (redesenho de comparação visual): somam direto\nna fórmula rolada (ex.: Amplificador aplicado), sem alterar o atributo base nem a Maestria.\n**Opcional** por retrocompatibilidade e parcial — atributo ausente cai em 0."
            },
            "dadosTeste": {
                "type": "object",
                "additionalProperties": true,
                "description": "Ajuste manual de quantos **dados** o atributo rola em testes/rolagens (distinto de\n`modificadoresTeste`, que soma no **resultado**) — some ao atributo efetivo (lesão) só na\ncontagem de dados do pool, sem alterar o atributo base nem Energia/Deslocamento/Vida/Maestria.\nManual apenas — Lesões/Sequelas/Condições não o alimentam automaticamente. Sem piso: pode\nzerar/negativar, disparando a desvantagem intrínseca já existente no motor de rolagem\n(atributo ≤ 0 → rola `2+|attr|` dados e mantém o menor). **Opcional** por retrocompatibilidade\ne parcial — atributo ausente cai em 0."
            },
            "contrato": {
                "type": "string",
                "description": "Número do Contrato do agente (m3-40) — texto livre, exibido como \"CONTRATO — 0000\" ao lado do\nnome no cabeçalho da Identidade. Editável **só pelo mestre** da campanha (`ehMestre()` no\n`FichaVisualizacao`; o backend trava o dono em `alterarFicha`). **Opcional** — ausente em\nfichas anteriores a esta task e enquanto o mestre não o define. Sem geração/validação\nautomática — o mestre digita o número livremente (fora de escopo desta task)."
            },
            "historia": {
                "type": "string",
                "description": "Texto livre de história do agente (m3-50) — visível e editável só por **dono** e **mestre**;\num visualizador só-acesso nunca a recebe (o backend a omite em `FichaService.recuperarFicha` e\nno broadcast `ficha:alterada` — `omitirCamposPrivados`, `backend/src/modules/ficha/\nficha-campos-privados.util.ts`). **Opcional**: ausente para quem não pode vê-la e em fichas sem\ntexto definido."
            }
        },
        "required": [
            "classe",
            "arquetipo",
            "nivel",
            "prestigio",
            "atributos",
            "maestria",
            "estado",
            "habilidades",
            "inventario"
        ],
        "additionalProperties": false,
        "description": "Documento completo `ficha.dados` de uma ficha de jogador — a forma final do\nJSONB (m3-01, estendido em m3-10). Consumível por backend e frontend sem redefinição."
    },
    "FichaCombateSincronizarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "campanhaId": {
                "type": "number"
            }
        },
        "required": [
            "id",
            "campanhaId"
        ],
        "additionalProperties": false,
        "description": "A ficha que mudou e o combate da campanha que a mostra."
    },
    "LivroTextoDiffDto": {
        "type": "object",
        "properties": {
            "operacao": {
                "type": "string",
                "enum": [
                    "IGUAL",
                    "ADICIONADO",
                    "REMOVIDO",
                    "FORMATACAO"
                ]
            },
            "texto": {
                "type": "string"
            },
            "marcasAntes": {
                "type": "array",
                "items": {
                    "type": "string"
                }
            },
            "marcasDepois": {
                "type": "array",
                "items": {
                    "type": "string"
                }
            }
        },
        "required": [
            "operacao",
            "texto"
        ],
        "additionalProperties": false,
        "description": "Trecho do diff por palavras de um texto rico. As marcações (`negrito`, `italico`, `link-interno`,\n`link-externo`, `nivel-ameaca`) vêm em `marcasAntes`/`marcasDepois` só quando a operação é\n`FORMATACAO` (mesma palavra, marcação diferente)."
    },
    "LivroCampoAlteradoDto": {
        "type": "object",
        "properties": {
            "campo": {
                "type": "string"
            },
            "antes": {
                "type": "object",
                "additionalProperties": true,
                "description": "`null` quando o campo não existia antes (ou deixou de existir depois)."
            },
            "depois": {
                "type": "object",
                "additionalProperties": true
            },
            "texto": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/LivroTextoDiffDto"
                },
                "description": "Presente quando o campo é um texto rico: o diff por palavras."
            }
        },
        "required": [
            "campo",
            "antes",
            "depois"
        ],
        "additionalProperties": false,
        "description": "Um campo de `dados` que mudou; `campo` é o caminho dentro de `dados` (ex.: `linhas.2.0`)."
    },
    "LivroPosicaoMudancaDto": {
        "type": "object",
        "properties": {
            "paiAntes": {
                "type": "string"
            },
            "paiDepois": {
                "type": "string"
            },
            "ordemAntes": {
                "type": "number"
            },
            "ordemDepois": {
                "type": "number"
            }
        },
        "required": [
            "paiAntes",
            "paiDepois",
            "ordemAntes",
            "ordemDepois"
        ],
        "additionalProperties": false,
        "description": "Onde a peça estava e onde está (para `MOVIDA`). `paiAntes`/`paiDepois` são identificadores."
    },
    "LivroMudancaDto": {
        "type": "object",
        "properties": {
            "identificador": {
                "type": "string"
            },
            "tipo": {
                "type": "string",
                "enum": [
                    "SECAO",
                    "PARAGRAFO",
                    "EXEMPLO",
                    "FORMULA",
                    "NOTA",
                    "LISTA",
                    "TABELA",
                    "HABILIDADE",
                    "CLASSE",
                    "ARQUETIPO",
                    "SUBCLASSE",
                    "ORIGENS",
                    "ORIGEM",
                    "TERMOS",
                    "TERMO",
                    "EQUIPAMENTOS",
                    "EQUIPAMENTO",
                    "MODIFICACOES",
                    "MODIFICACAO",
                    "AMPLIFICADORES",
                    "AMPLIFICADOR",
                    "MODULOS",
                    "NIVEIS_AMEACA",
                    "FICHA_CRIATURA",
                    "HABILIDADE_CRIATURA",
                    "ROTEIRO",
                    "FAIXAS",
                    "GRADE",
                    "ABERTURA",
                    "GENERICO"
                ]
            },
            "caminho": {
                "type": "array",
                "items": {
                    "type": "string"
                },
                "description": "Títulos das peças ancestrais até a peça (a própria incluída); da versão atual, exceto `REMOVIDA`."
            },
            "situacao": {
                "type": "string",
                "enum": [
                    "NOVA",
                    "REMOVIDA",
                    "ALTERADA",
                    "MOVIDA"
                ]
            },
            "campos": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/LivroCampoAlteradoDto"
                }
            },
            "posicao": {
                "$ref": "#/components/schemas/LivroPosicaoMudancaDto"
            }
        },
        "required": [
            "identificador",
            "tipo",
            "caminho",
            "situacao"
        ],
        "additionalProperties": false,
        "description": "Uma mudança de uma peça. Uma peça alterada e movida ao mesmo tempo gera duas mudanças com o mesmo\n`identificador` (`ALTERADA` e `MOVIDA`). `campos` só existe em `ALTERADA` e `posicao` só em `MOVIDA`."
    },
    "LivroComparacaoResumoDto": {
        "type": "object",
        "properties": {
            "total": {
                "type": "number"
            },
            "porSituacao": {
                "type": "object",
                "additionalProperties": true
            },
            "porTipo": {
                "type": "object",
                "additionalProperties": true
            }
        },
        "required": [
            "total",
            "porSituacao",
            "porTipo"
        ],
        "additionalProperties": false,
        "description": "Contagens agregadas, para o diálogo de publicação e o contador da Oficina."
    },
    "LivroComparacaoDto": {
        "type": "object",
        "properties": {
            "mudancas": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/LivroMudancaDto"
                }
            },
            "resumo": {
                "$ref": "#/components/schemas/LivroComparacaoResumoDto"
            }
        },
        "required": [
            "mudancas",
            "resumo"
        ],
        "additionalProperties": false,
        "description": "Resultado de `compararLivros`: as mudanças em ordem estável e o resumo."
    },
    "LivroResumoDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "codigo": {
                "type": "string"
            },
            "titulo": {
                "type": "string"
            },
            "ordem": {
                "type": "number"
            }
        },
        "required": [
            "id",
            "codigo",
            "titulo",
            "ordem"
        ],
        "additionalProperties": false,
        "description": "Livro de regras (Sistema, Guia do Mestre, expansões). `codigo` vira a URL `/regras/<codigo>`."
    },
    "LivroCodigoRecuperarDto": {
        "type": "object",
        "properties": {
            "codigo": {
                "type": "string"
            }
        },
        "required": [
            "codigo"
        ],
        "additionalProperties": false
    },
    "RegraPecaRecuperadaDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "livroId": {
                "type": "number"
            },
            "pecaPaiId": {
                "type": "number"
            },
            "tipo": {
                "type": "string",
                "enum": [
                    "SECAO",
                    "PARAGRAFO",
                    "EXEMPLO",
                    "FORMULA",
                    "NOTA",
                    "LISTA",
                    "TABELA",
                    "HABILIDADE",
                    "CLASSE",
                    "ARQUETIPO",
                    "SUBCLASSE",
                    "ORIGENS",
                    "ORIGEM",
                    "TERMOS",
                    "TERMO",
                    "EQUIPAMENTOS",
                    "EQUIPAMENTO",
                    "MODIFICACOES",
                    "MODIFICACAO",
                    "AMPLIFICADORES",
                    "AMPLIFICADOR",
                    "MODULOS",
                    "NIVEIS_AMEACA",
                    "FICHA_CRIATURA",
                    "HABILIDADE_CRIATURA",
                    "ROTEIRO",
                    "FAIXAS",
                    "GRADE",
                    "ABERTURA",
                    "GENERICO"
                ]
            },
            "identificador": {
                "type": "string"
            },
            "ancora": {
                "type": "string"
            },
            "ordem": {
                "type": "number"
            },
            "dados": {
                "oneOf": [
                    {
                        "$ref": "#/components/schemas/LivroSecaoDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroTextoDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroListaDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroTabelaDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroHabilidadeDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroClasseDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroArquetipoDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroSubclasseDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroOrigensDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroOrigemDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroTermosDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroTermoDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroEquipamentosDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroEquipamentoDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroModificacoesDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroModificacaoDadosDto"
                    },
                    {
                        "type": "object",
                        "additionalProperties": true
                    },
                    {
                        "$ref": "#/components/schemas/LivroAmplificadorDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroModulosDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroNiveisAmeacaDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroFichaCriaturaDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroHabilidadeCriaturaDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroRoteiroDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroFaixasDadosDto"
                    },
                    {
                        "type": "object",
                        "additionalProperties": true
                    },
                    {
                        "type": "object",
                        "additionalProperties": true
                    },
                    {
                        "$ref": "#/components/schemas/LivroAberturaDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroGenericoDadosDto"
                    }
                ]
            },
            "revisao": {
                "type": "number"
            }
        },
        "required": [
            "id",
            "livroId",
            "pecaPaiId",
            "tipo",
            "identificador",
            "ancora",
            "ordem",
            "dados",
            "revisao"
        ],
        "additionalProperties": false,
        "description": "Peça da cópia de trabalho (`regra_peca`), com o `dados` completo."
    },
    "RegraPecaRecuperarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false
    },
    "RegraPecaIdentificadorRecuperarDto": {
        "type": "object",
        "properties": {
            "identificador": {
                "type": "string"
            }
        },
        "required": [
            "identificador"
        ],
        "additionalProperties": false
    },
    "RegraPecaArvoreListarDto": {
        "type": "object",
        "properties": {
            "livroId": {
                "type": "number"
            }
        },
        "required": [
            "livroId"
        ],
        "additionalProperties": false
    },
    "RegraPecaArvoreItemDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "livroId": {
                "type": "number"
            },
            "pecaPaiId": {
                "type": "number"
            },
            "tipo": {
                "type": "string",
                "enum": [
                    "SECAO",
                    "PARAGRAFO",
                    "EXEMPLO",
                    "FORMULA",
                    "NOTA",
                    "LISTA",
                    "TABELA",
                    "HABILIDADE",
                    "CLASSE",
                    "ARQUETIPO",
                    "SUBCLASSE",
                    "ORIGENS",
                    "ORIGEM",
                    "TERMOS",
                    "TERMO",
                    "EQUIPAMENTOS",
                    "EQUIPAMENTO",
                    "MODIFICACOES",
                    "MODIFICACAO",
                    "AMPLIFICADORES",
                    "AMPLIFICADOR",
                    "MODULOS",
                    "NIVEIS_AMEACA",
                    "FICHA_CRIATURA",
                    "HABILIDADE_CRIATURA",
                    "ROTEIRO",
                    "FAIXAS",
                    "GRADE",
                    "ABERTURA",
                    "GENERICO"
                ]
            },
            "identificador": {
                "type": "string"
            },
            "ancora": {
                "type": "string"
            },
            "ordem": {
                "type": "number"
            },
            "dados": {
                "oneOf": [
                    {
                        "$ref": "#/components/schemas/LivroSecaoDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroTextoDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroListaDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroTabelaDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroHabilidadeDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroClasseDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroArquetipoDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroSubclasseDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroOrigensDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroOrigemDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroTermosDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroTermoDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroEquipamentosDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroEquipamentoDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroModificacoesDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroModificacaoDadosDto"
                    },
                    {
                        "type": "object",
                        "additionalProperties": true
                    },
                    {
                        "$ref": "#/components/schemas/LivroAmplificadorDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroModulosDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroNiveisAmeacaDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroFichaCriaturaDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroHabilidadeCriaturaDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroRoteiroDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroFaixasDadosDto"
                    },
                    {
                        "type": "object",
                        "additionalProperties": true
                    },
                    {
                        "type": "object",
                        "additionalProperties": true
                    },
                    {
                        "$ref": "#/components/schemas/LivroAberturaDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroGenericoDadosDto"
                    }
                ]
            },
            "revisao": {
                "type": "number"
            }
        },
        "required": [
            "id",
            "livroId",
            "pecaPaiId",
            "tipo",
            "identificador",
            "ancora",
            "ordem",
            "dados",
            "revisao"
        ],
        "additionalProperties": false,
        "description": "Linha da árvore do livro (plana, ordenada por pai e `ordem`); a service monta o aninhamento."
    },
    "RegraPecaRemoverDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "revisao": {
                "type": "number"
            }
        },
        "required": [
            "id",
            "revisao"
        ],
        "additionalProperties": false,
        "description": "Exclui (soft) a peça e todas as descendentes, se `revisao` for a do banco."
    },
    "RegraPecaAncorasAntigasListarDto": {
        "type": "object",
        "properties": {
            "livroId": {
                "type": "number"
            }
        },
        "required": [
            "livroId"
        ],
        "additionalProperties": false
    },
    "RegraPecaAncoraAntigaResumoDto": {
        "type": "object",
        "properties": {
            "regraPecaId": {
                "type": "number"
            },
            "identificador": {
                "type": "string"
            },
            "ancora": {
                "type": "string"
            }
        },
        "required": [
            "regraPecaId",
            "identificador",
            "ancora"
        ],
        "additionalProperties": false,
        "description": "Âncora que a peça já teve, com o identificador da peça a que hoje ela leva."
    },
    "LivroVersaoRecuperadaDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "livroId": {
                "type": "number"
            },
            "situacao": {
                "type": "string",
                "enum": [
                    "RASCUNHO",
                    "PUBLICADA"
                ]
            },
            "numero": {
                "type": "string"
            },
            "formato": {
                "type": "number"
            },
            "conteudo": {
                "$ref": "#/components/schemas/LivroVersaoConteudoDto"
            },
            "publicacaoData": {
                "type": "string",
                "description": "Instante da publicação, texto ISO em UTC."
            },
            "usuarioId": {
                "type": "number"
            },
            "nota": {
                "type": "string"
            }
        },
        "required": [
            "id",
            "livroId",
            "situacao",
            "numero",
            "formato",
            "conteudo",
            "publicacaoData",
            "usuarioId",
            "nota"
        ],
        "additionalProperties": false,
        "description": "Fotografia completa de um livro (`livro_versao`), com o conteúdo."
    },
    "LivroVersaoRecuperarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false
    },
    "LivroVersaoAtualRecuperarDto": {
        "type": "object",
        "properties": {
            "livroId": {
                "type": "number"
            },
            "situacao": {
                "type": "string",
                "enum": [
                    "RASCUNHO",
                    "PUBLICADA"
                ]
            }
        },
        "required": [
            "livroId",
            "situacao"
        ],
        "additionalProperties": false,
        "description": "A fotografia mais recente de um livro numa situação."
    },
    "LivroVersoesListarDto": {
        "type": "object",
        "properties": {
            "livroId": {
                "type": "number"
            }
        },
        "required": [
            "livroId"
        ],
        "additionalProperties": false
    },
    "LivroVersaoResumoDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "livroId": {
                "type": "number"
            },
            "situacao": {
                "type": "string",
                "enum": [
                    "RASCUNHO",
                    "PUBLICADA"
                ]
            },
            "numero": {
                "type": "string"
            },
            "formato": {
                "type": "number"
            },
            "publicacaoData": {
                "type": "string"
            },
            "usuarioId": {
                "type": "number"
            },
            "nota": {
                "type": "string"
            }
        },
        "required": [
            "id",
            "livroId",
            "situacao",
            "numero",
            "formato",
            "publicacaoData",
            "usuarioId",
            "nota"
        ],
        "additionalProperties": false,
        "description": "Fotografia sem o conteúdo, para listar o histórico."
    },
    "LivroImportadoDto": {
        "type": "object",
        "properties": {
            "livroId": {
                "type": "number"
            },
            "codigo": {
                "type": "string"
            },
            "numero": {
                "type": "string"
            },
            "pecas": {
                "type": "number"
            },
            "versaoId": {
                "type": "number"
            }
        },
        "required": [
            "livroId",
            "codigo",
            "numero",
            "pecas",
            "versaoId"
        ],
        "additionalProperties": false
    },
    "LivroLeituraDto": {
        "type": "object",
        "properties": {
            "codigo": {
                "type": "string"
            },
            "titulo": {
                "type": "string"
            },
            "situacao": {
                "type": "string",
                "enum": [
                    "RASCUNHO",
                    "PUBLICADA"
                ]
            },
            "numero": {
                "type": "string"
            },
            "publicacaoData": {
                "type": "string",
                "description": "Instante da publicação, texto ISO em UTC."
            },
            "conteudo": {
                "$ref": "#/components/schemas/LivroVersaoConteudoDto"
            }
        },
        "required": [
            "codigo",
            "titulo",
            "situacao",
            "numero",
            "publicacaoData",
            "conteudo"
        ],
        "additionalProperties": false,
        "description": "Livro como o leitor o recebe: a fotografia visível ao papel, sem dados internos de quem publicou."
    },
    "LivroListarDto": {
        "type": "object",
        "properties": {
            "tipoUsuario": {
                "type": "string",
                "enum": [
                    "NORMAL",
                    "ADMIN",
                    "TESTER"
                ]
            }
        },
        "required": [
            "tipoUsuario"
        ],
        "additionalProperties": false,
        "description": "Lista os livros visíveis ao papel global de quem pede (`null` = visitante sem login)."
    },
    "LivroLeituraRecuperarDto": {
        "type": "object",
        "properties": {
            "codigo": {
                "type": "string"
            },
            "tipoUsuario": {
                "type": "string",
                "enum": [
                    "NORMAL",
                    "ADMIN",
                    "TESTER"
                ]
            }
        },
        "required": [
            "codigo",
            "tipoUsuario"
        ],
        "additionalProperties": false,
        "description": "Papel global de quem pede (`null` = visitante sem login), com o livro pedido pelo código."
    },
    "LivroVersaoPorCodigoRecuperarDto": {
        "type": "object",
        "properties": {
            "codigo": {
                "type": "string"
            },
            "id": {
                "type": "number"
            }
        },
        "required": [
            "codigo",
            "id"
        ],
        "additionalProperties": false,
        "description": "Fotografia pedida por id dentro de um livro (só `ADMIN`)."
    },
    "LivroPublicarDto": {
        "type": "object",
        "properties": {
            "codigo": {
                "type": "string"
            },
            "situacao": {
                "type": "string",
                "enum": [
                    "RASCUNHO",
                    "PUBLICADA"
                ]
            },
            "numero": {
                "type": "string",
                "description": "Número editorial (ex.: `4.1.5`)."
            },
            "nota": {
                "type": "string"
            }
        },
        "required": [
            "codigo",
            "situacao",
            "numero"
        ],
        "additionalProperties": false,
        "description": "Publica o estado atual da cópia de trabalho como rascunho ou versão (só `ADMIN`)."
    },
    "LivroPublicadoDto": {
        "type": "object",
        "properties": {
            "versao": {
                "$ref": "#/components/schemas/LivroVersaoResumoDto"
            },
            "pendencias": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/LivroPendenciaDto"
                }
            }
        },
        "required": [
            "versao",
            "pendencias"
        ],
        "additionalProperties": false,
        "description": "Fotografia criada e as pendências que ainda restavam (só um rascunho publica com pendência)."
    },
    "RegraPecaDadosAlterarDto": {
        "type": "object",
        "properties": {
            "codigo": {
                "type": "string"
            },
            "id": {
                "type": "number"
            },
            "dados": {
                "oneOf": [
                    {
                        "$ref": "#/components/schemas/LivroSecaoDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroTextoDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroListaDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroTabelaDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroHabilidadeDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroClasseDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroArquetipoDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroSubclasseDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroOrigensDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroOrigemDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroTermosDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroTermoDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroEquipamentosDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroEquipamentoDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroModificacoesDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroModificacaoDadosDto"
                    },
                    {
                        "type": "object",
                        "additionalProperties": true
                    },
                    {
                        "$ref": "#/components/schemas/LivroAmplificadorDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroModulosDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroNiveisAmeacaDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroFichaCriaturaDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroHabilidadeCriaturaDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroRoteiroDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroFaixasDadosDto"
                    },
                    {
                        "type": "object",
                        "additionalProperties": true
                    },
                    {
                        "type": "object",
                        "additionalProperties": true
                    },
                    {
                        "$ref": "#/components/schemas/LivroAberturaDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroGenericoDadosDto"
                    }
                ]
            },
            "revisao": {
                "type": "number"
            }
        },
        "required": [
            "codigo",
            "id",
            "dados",
            "revisao"
        ],
        "additionalProperties": false,
        "description": "Altera o `dados` de uma peça do livro `codigo` (só `ADMIN`); `revisao` é a que o cliente leu."
    },
    "RegraPecaAlteradaDto": {
        "type": "object",
        "properties": {
            "peca": {
                "$ref": "#/components/schemas/RegraPecaRecuperadaDto"
            }
        },
        "required": [
            "peca"
        ],
        "additionalProperties": false
    },
    "RegraPecaPosicaoAlterarDto": {
        "type": "object",
        "properties": {
            "codigo": {
                "type": "string"
            },
            "id": {
                "type": "number"
            },
            "pecaPaiId": {
                "type": "number"
            },
            "indice": {
                "type": "number"
            },
            "revisao": {
                "type": "number"
            }
        },
        "required": [
            "codigo",
            "id",
            "pecaPaiId",
            "indice",
            "revisao"
        ],
        "additionalProperties": false,
        "description": "Move a peça para o pai informado, na posição `indice` entre as irmãs (0 = primeira)."
    },
    "RegraPecaMovidaDto": {
        "type": "object",
        "properties": {
            "pecas": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/RegraPecaArvoreItemDto"
                }
            }
        },
        "required": [
            "pecas"
        ],
        "additionalProperties": false,
        "description": "A peça movida e as irmãs cuja `ordem` mudou, com a posição nova de cada uma."
    },
    "RegraPecaDuplicarDto": {
        "type": "object",
        "properties": {
            "codigo": {
                "type": "string"
            },
            "id": {
                "type": "number"
            }
        },
        "required": [
            "codigo",
            "id"
        ],
        "additionalProperties": false
    },
    "RegraPecaDuplicadaDto": {
        "type": "object",
        "properties": {
            "copiaId": {
                "type": "number",
                "description": "Id da raiz da cópia."
            },
            "pecas": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/RegraPecaArvoreItemDto"
                }
            }
        },
        "required": [
            "copiaId",
            "pecas"
        ],
        "additionalProperties": false,
        "description": "A cópia (raiz e descendentes, identificadores novos, sem âncora) e as irmãs reordenadas."
    },
    "RegraPecaExcluirDto": {
        "type": "object",
        "properties": {
            "codigo": {
                "type": "string"
            },
            "id": {
                "type": "number"
            },
            "revisao": {
                "type": "number"
            }
        },
        "required": [
            "codigo",
            "id",
            "revisao"
        ],
        "additionalProperties": false
    },
    "RegraPecaExcluidaDto": {
        "type": "object",
        "properties": {
            "removidas": {
                "type": "number",
                "description": "Quantas peças saíram (a peça e as descendentes)."
            }
        },
        "required": [
            "removidas"
        ],
        "additionalProperties": false
    },
    "RegraPecaRestaurarDto": {
        "type": "object",
        "properties": {
            "codigo": {
                "type": "string"
            },
            "id": {
                "type": "number"
            }
        },
        "required": [
            "codigo",
            "id"
        ],
        "additionalProperties": false
    },
    "RegraPecaRestauradaDto": {
        "type": "object",
        "properties": {
            "pecas": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/RegraPecaArvoreItemDto"
                }
            }
        },
        "required": [
            "pecas"
        ],
        "additionalProperties": false
    },
    "RegraPecaCriarDto": {
        "type": "object",
        "properties": {
            "codigo": {
                "type": "string"
            },
            "tipo": {
                "type": "string",
                "enum": [
                    "SECAO",
                    "PARAGRAFO",
                    "EXEMPLO",
                    "FORMULA",
                    "NOTA",
                    "LISTA",
                    "TABELA",
                    "HABILIDADE",
                    "CLASSE",
                    "ARQUETIPO",
                    "SUBCLASSE",
                    "ORIGENS",
                    "ORIGEM",
                    "TERMOS",
                    "TERMO",
                    "EQUIPAMENTOS",
                    "EQUIPAMENTO",
                    "MODIFICACOES",
                    "MODIFICACAO",
                    "AMPLIFICADORES",
                    "AMPLIFICADOR",
                    "MODULOS",
                    "NIVEIS_AMEACA",
                    "FICHA_CRIATURA",
                    "HABILIDADE_CRIATURA",
                    "ROTEIRO",
                    "FAIXAS",
                    "GRADE",
                    "ABERTURA",
                    "GENERICO"
                ]
            },
            "pecaPaiId": {
                "type": "number"
            },
            "indice": {
                "type": "number"
            },
            "dados": {
                "oneOf": [
                    {
                        "$ref": "#/components/schemas/LivroSecaoDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroTextoDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroListaDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroTabelaDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroHabilidadeDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroClasseDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroArquetipoDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroSubclasseDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroOrigensDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroOrigemDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroTermosDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroTermoDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroEquipamentosDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroEquipamentoDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroModificacoesDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroModificacaoDadosDto"
                    },
                    {
                        "type": "object",
                        "additionalProperties": true
                    },
                    {
                        "$ref": "#/components/schemas/LivroAmplificadorDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroModulosDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroNiveisAmeacaDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroFichaCriaturaDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroHabilidadeCriaturaDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroRoteiroDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroFaixasDadosDto"
                    },
                    {
                        "type": "object",
                        "additionalProperties": true
                    },
                    {
                        "type": "object",
                        "additionalProperties": true
                    },
                    {
                        "$ref": "#/components/schemas/LivroAberturaDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroGenericoDadosDto"
                    }
                ]
            },
            "filhos": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/RegraPecaEsqueletoDto"
                },
                "description": "Filhos do esqueleto (ex.: a habilidade inicial do arquétipo), criados junto com a peça."
            }
        },
        "required": [
            "codigo",
            "tipo",
            "pecaPaiId",
            "indice",
            "dados"
        ],
        "additionalProperties": false,
        "description": "Cria uma peça do livro `codigo` dentro de `pecaPaiId` (`null` = raiz), na posição `indice`."
    },
    "RegraPecaEsqueletoDto": {
        "type": "object",
        "properties": {
            "tipo": {
                "type": "string",
                "enum": [
                    "SECAO",
                    "PARAGRAFO",
                    "EXEMPLO",
                    "FORMULA",
                    "NOTA",
                    "LISTA",
                    "TABELA",
                    "HABILIDADE",
                    "CLASSE",
                    "ARQUETIPO",
                    "SUBCLASSE",
                    "ORIGENS",
                    "ORIGEM",
                    "TERMOS",
                    "TERMO",
                    "EQUIPAMENTOS",
                    "EQUIPAMENTO",
                    "MODIFICACOES",
                    "MODIFICACAO",
                    "AMPLIFICADORES",
                    "AMPLIFICADOR",
                    "MODULOS",
                    "NIVEIS_AMEACA",
                    "FICHA_CRIATURA",
                    "HABILIDADE_CRIATURA",
                    "ROTEIRO",
                    "FAIXAS",
                    "GRADE",
                    "ABERTURA",
                    "GENERICO"
                ]
            },
            "dados": {
                "oneOf": [
                    {
                        "$ref": "#/components/schemas/LivroSecaoDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroTextoDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroListaDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroTabelaDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroHabilidadeDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroClasseDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroArquetipoDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroSubclasseDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroOrigensDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroOrigemDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroTermosDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroTermoDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroEquipamentosDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroEquipamentoDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroModificacoesDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroModificacaoDadosDto"
                    },
                    {
                        "type": "object",
                        "additionalProperties": true
                    },
                    {
                        "$ref": "#/components/schemas/LivroAmplificadorDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroModulosDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroNiveisAmeacaDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroFichaCriaturaDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroHabilidadeCriaturaDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroRoteiroDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroFaixasDadosDto"
                    },
                    {
                        "type": "object",
                        "additionalProperties": true
                    },
                    {
                        "type": "object",
                        "additionalProperties": true
                    },
                    {
                        "$ref": "#/components/schemas/LivroAberturaDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroGenericoDadosDto"
                    }
                ]
            },
            "filhos": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/RegraPecaEsqueletoDto"
                }
            }
        },
        "required": [
            "tipo",
            "dados",
            "filhos"
        ],
        "additionalProperties": false,
        "description": "Peça a criar com o que nasce dentro dela; o esqueleto de cada tipo vem de `criarEsqueletoPeca`."
    },
    "RegraPecaCriadaDto": {
        "type": "object",
        "properties": {
            "peca": {
                "$ref": "#/components/schemas/RegraPecaRecuperadaDto"
            },
            "pecas": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/RegraPecaArvoreItemDto"
                }
            },
            "filhas": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/RegraPecaArvoreItemDto"
                },
                "description": "Descendentes criadas junto (vazio quando a peça nasceu sem filhos)."
            }
        },
        "required": [
            "peca",
            "pecas",
            "filhas"
        ],
        "additionalProperties": false,
        "description": "A peça criada, as filhas do esqueleto e as irmãs que mudaram de posição para abrir espaço."
    },
    "RegraPecaNomeAlterarDto": {
        "type": "object",
        "properties": {
            "codigo": {
                "type": "string"
            },
            "id": {
                "type": "number"
            },
            "nome": {
                "type": "string"
            },
            "revisao": {
                "type": "number"
            }
        },
        "required": [
            "codigo",
            "id",
            "nome",
            "revisao"
        ],
        "additionalProperties": false,
        "description": "Renomeia a peça: troca o nome/título e a âncora, guardando a antiga; `revisao` é a que o cliente leu."
    },
    "RegraPecaNomeAlteradaDto": {
        "type": "object",
        "properties": {
            "peca": {
                "$ref": "#/components/schemas/RegraPecaRecuperadaDto"
            },
            "ancoraAntiga": {
                "type": "string",
                "description": "Âncora que a peça deixou de usar e que continua levando a ela; `null` se não tinha ou não mudou."
            }
        },
        "required": [
            "peca",
            "ancoraAntiga"
        ],
        "additionalProperties": false,
        "description": "A peça renomeada (já com a âncora nova e a revisão seguinte)."
    },
    "RegraPecaPorCodigoRecuperarDto": {
        "type": "object",
        "properties": {
            "codigo": {
                "type": "string"
            },
            "id": {
                "type": "number"
            }
        },
        "required": [
            "codigo",
            "id"
        ],
        "additionalProperties": false,
        "description": "Uma peça de um livro, pelo código dele."
    },
    "LivroBloquearDto": {
        "type": "object",
        "properties": {
            "livroId": {
                "type": "number"
            }
        },
        "required": [
            "livroId"
        ],
        "additionalProperties": false,
        "description": "O livro segurado até o fim da transação."
    },
    "LivroFotografiaVisivelRecuperarDto": {
        "type": "object",
        "properties": {
            "livroId": {
                "type": "number"
            },
            "tipoUsuario": {
                "type": "string",
                "enum": [
                    "NORMAL",
                    "ADMIN",
                    "TESTER"
                ]
            }
        },
        "required": [
            "livroId",
            "tipoUsuario"
        ],
        "additionalProperties": false,
        "description": "A fotografia de um livro que o papel de quem lê pode ver."
    },
    "LivroFotografiaMontarDto": {
        "type": "object",
        "properties": {
            "livroId": {
                "type": "number"
            },
            "codigo": {
                "type": "string"
            },
            "titulo": {
                "type": "string"
            },
            "numero": {
                "type": "string"
            }
        },
        "required": [
            "livroId",
            "codigo",
            "titulo",
            "numero"
        ],
        "additionalProperties": false,
        "description": "A fotografia montada da cópia de trabalho."
    },
    "RegraPecaDoLivroRecuperarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "livroId": {
                "type": "number"
            }
        },
        "required": [
            "id",
            "livroId"
        ],
        "additionalProperties": false,
        "description": "Uma peça que precisa ser deste livro."
    },
    "RegraPecaAncoraDerivarDto": {
        "type": "object",
        "properties": {
            "livroId": {
                "type": "number"
            },
            "pecaId": {
                "type": "number"
            },
            "nome": {
                "type": "string"
            }
        },
        "required": [
            "livroId",
            "pecaId",
            "nome"
        ],
        "additionalProperties": false,
        "description": "A âncora derivada de um nome, sem colidir com as das outras peças do livro."
    },
    "RegraPecaAncoraInicialAtribuirDto": {
        "type": "object",
        "properties": {
            "livroId": {
                "type": "number"
            },
            "peca": {
                "$ref": "#/components/schemas/RegraPecaRecuperadaDto"
            }
        },
        "required": [
            "livroId",
            "peca"
        ],
        "additionalProperties": false,
        "description": "A primeira âncora de uma peça que acabou de ganhar nome."
    },
    "LivroPublicacaoDoLivroRecuperarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "livroId": {
                "type": "number"
            }
        },
        "required": [
            "id",
            "livroId"
        ],
        "additionalProperties": false,
        "description": "Uma publicação que precisa ser deste livro."
    },
    "RegraPecaAncoraInicialGravarDto": {
        "type": "object",
        "properties": {
            "livroId": {
                "type": "number"
            },
            "pecaId": {
                "type": "number"
            },
            "nome": {
                "type": "string"
            }
        },
        "required": [
            "livroId",
            "pecaId",
            "nome"
        ],
        "additionalProperties": false,
        "description": "A primeira âncora de uma peça, já com o nome de onde ela sai."
    },
    "RegraPecaFilhasCriarDto": {
        "type": "object",
        "properties": {
            "livroId": {
                "type": "number"
            },
            "pecaPaiId": {
                "type": "number"
            },
            "filhos": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/RegraPecaEsqueletoDto"
                }
            }
        },
        "required": [
            "livroId",
            "pecaPaiId",
            "filhos"
        ],
        "additionalProperties": false,
        "description": "As filhas do esqueleto de uma peça que acabou de ser criada."
    },
    "RegraPecaCopiarDto": {
        "type": "object",
        "properties": {
            "livroId": {
                "type": "number"
            },
            "arvore": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/RegraPecaArvoreItemDto"
                }
            },
            "modelo": {
                "$ref": "#/components/schemas/RegraPecaArvoreItemDto"
            },
            "pecaPaiId": {
                "type": "number"
            },
            "ordem": {
                "type": "number"
            }
        },
        "required": [
            "livroId",
            "arvore",
            "modelo",
            "pecaPaiId",
            "ordem"
        ],
        "additionalProperties": false,
        "description": "A cópia de uma peça, com as descendentes."
    },
    "LivroPacoteItemDto": {
        "type": "object",
        "properties": {
            "codigo": {
                "type": "string"
            },
            "titulo": {
                "type": "string"
            },
            "ordem": {
                "type": "number"
            },
            "numero": {
                "type": "string"
            },
            "formato": {
                "type": "number"
            },
            "publicacaoData": {
                "type": "string"
            },
            "nota": {
                "type": "string"
            },
            "conteudo": {
                "$ref": "#/components/schemas/LivroVersaoConteudoDto"
            }
        },
        "required": [
            "codigo",
            "titulo",
            "ordem",
            "numero",
            "formato",
            "publicacaoData",
            "nota",
            "conteudo"
        ],
        "additionalProperties": false,
        "description": "Publicação portátil: não inclui ids relacionais, autoria ou cópia de trabalho."
    },
    "LivroPacoteDto": {
        "type": "object",
        "properties": {
            "formato": {
                "type": "number"
            },
            "exportacaoData": {
                "type": "string"
            },
            "livros": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/LivroPacoteItemDto"
                }
            },
            "sha256": {
                "type": "string"
            }
        },
        "required": [
            "formato",
            "exportacaoData",
            "livros",
            "sha256"
        ],
        "additionalProperties": false,
        "description": "SHA-256 do JSON canônico sem sha256: integridade, sem assinatura de procedência."
    },
    "LivroSecaoDadosDto": {
        "type": "object",
        "properties": {
            "titulo": {
                "type": "string"
            },
            "nivel": {
                "type": "number",
                "enum": [
                    1,
                    2,
                    3,
                    4
                ]
            },
            "glifo": {
                "type": "string",
                "enum": [
                    "⬢",
                    "⬡",
                    "⬥",
                    "⬦"
                ]
            },
            "origemTabela": {
                "type": "boolean",
                "description": "Título extraído do cabeçalho de uma tabela."
            }
        },
        "required": [
            "titulo",
            "nivel",
            "glifo"
        ],
        "additionalProperties": false
    },
    "LivroTextoDadosDto": {
        "type": "object",
        "properties": {
            "trechos": {
                "type": "array",
                "items": {
                    "oneOf": [
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        }
                    ]
                }
            }
        },
        "required": [
            "trechos"
        ],
        "additionalProperties": false,
        "description": "Dados de PARAGRAFO, EXEMPLO, FORMULA e NOTA: só o texto rico."
    },
    "LivroListaDadosDto": {
        "type": "object",
        "properties": {
            "ordenada": {
                "type": "boolean"
            },
            "inicio": {
                "type": "number"
            },
            "itens": {
                "type": "array",
                "items": {
                    "type": "array",
                    "items": {
                        "oneOf": [
                            {
                                "type": "object",
                                "additionalProperties": true
                            },
                            {
                                "type": "object",
                                "additionalProperties": true
                            }
                        ]
                    }
                }
            }
        },
        "required": [
            "ordenada",
            "inicio",
            "itens"
        ],
        "additionalProperties": false
    },
    "LivroTabelaDadosDto": {
        "type": "object",
        "properties": {
            "cabecalho": {
                "type": "array",
                "items": {
                    "type": "array",
                    "items": {
                        "oneOf": [
                            {
                                "type": "object",
                                "additionalProperties": true
                            },
                            {
                                "type": "object",
                                "additionalProperties": true
                            },
                            {
                                "type": "object",
                                "additionalProperties": true
                            },
                            {
                                "type": "object",
                                "additionalProperties": true
                            },
                            {
                                "type": "object",
                                "additionalProperties": true
                            },
                            {
                                "type": "object",
                                "additionalProperties": true
                            }
                        ]
                    }
                }
            },
            "linhas": {
                "type": "array",
                "items": {
                    "type": "array",
                    "items": {
                        "type": "array",
                        "items": {
                            "oneOf": [
                                {
                                    "type": "object",
                                    "additionalProperties": true
                                },
                                {
                                    "type": "object",
                                    "additionalProperties": true
                                },
                                {
                                    "type": "object",
                                    "additionalProperties": true
                                },
                                {
                                    "type": "object",
                                    "additionalProperties": true
                                },
                                {
                                    "type": "object",
                                    "additionalProperties": true
                                },
                                {
                                    "type": "object",
                                    "additionalProperties": true
                                }
                            ]
                        }
                    }
                }
            },
            "emPares": {
                "type": "boolean",
                "description": "Apresentação: as colunas viram duas metades independentes, uma sobre a outra."
            }
        },
        "required": [
            "cabecalho",
            "linhas"
        ],
        "additionalProperties": false
    },
    "LivroHabilidadeDadosDto": {
        "type": "object",
        "properties": {
            "nome": {
                "type": "string"
            },
            "custo": {
                "oneOf": [
                    {
                        "type": "number"
                    },
                    {
                        "type": "string"
                    }
                ]
            },
            "reacao": {
                "type": "boolean"
            },
            "glifo": {
                "type": "string",
                "enum": [
                    "⬦",
                    "◈",
                    "◻"
                ]
            },
            "trechos": {
                "type": "array",
                "items": {
                    "oneOf": [
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        }
                    ]
                }
            },
            "inicial": {
                "type": "boolean",
                "description": "Habilidade inicial do arquétipo ou da subclasse."
            },
            "melhorada": {
                "type": "boolean",
                "description": "Habilidade geral melhorada por um arquétipo."
            }
        },
        "required": [
            "nome",
            "custo",
            "reacao",
            "glifo",
            "trechos"
        ],
        "additionalProperties": false
    },
    "LivroSaudeRecursosDto": {
        "type": "object",
        "properties": {
            "vida": {
                "type": "array",
                "items": {
                    "oneOf": [
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        }
                    ]
                }
            },
            "energia": {
                "type": "array",
                "items": {
                    "oneOf": [
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        }
                    ]
                }
            }
        },
        "required": [
            "vida",
            "energia"
        ],
        "additionalProperties": false
    },
    "LivroClasseDadosDto": {
        "type": "object",
        "properties": {
            "nome": {
                "type": "string"
            },
            "citacao": {
                "type": "array",
                "items": {
                    "oneOf": [
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        }
                    ]
                }
            },
            "saude": {
                "$ref": "#/components/schemas/LivroSaudeRecursosDto"
            },
            "progressao": {
                "$ref": "#/components/schemas/LivroSaudeRecursosDto"
            },
            "cabecalho": {
                "type": "array",
                "items": {
                    "type": "array",
                    "items": {
                        "oneOf": [
                            {
                                "type": "object",
                                "additionalProperties": true
                            },
                            {
                                "type": "object",
                                "additionalProperties": true
                            },
                            {
                                "type": "object",
                                "additionalProperties": true
                            },
                            {
                                "type": "object",
                                "additionalProperties": true
                            },
                            {
                                "type": "object",
                                "additionalProperties": true
                            },
                            {
                                "type": "object",
                                "additionalProperties": true
                            }
                        ]
                    }
                },
                "description": "Tabela de progressão da classe, na ordem da fonte."
            },
            "linhas": {
                "type": "array",
                "items": {
                    "type": "array",
                    "items": {
                        "type": "array",
                        "items": {
                            "oneOf": [
                                {
                                    "type": "object",
                                    "additionalProperties": true
                                },
                                {
                                    "type": "object",
                                    "additionalProperties": true
                                },
                                {
                                    "type": "object",
                                    "additionalProperties": true
                                },
                                {
                                    "type": "object",
                                    "additionalProperties": true
                                },
                                {
                                    "type": "object",
                                    "additionalProperties": true
                                },
                                {
                                    "type": "object",
                                    "additionalProperties": true
                                }
                            ]
                        }
                    }
                }
            }
        },
        "required": [
            "nome",
            "citacao",
            "saude",
            "progressao",
            "cabecalho",
            "linhas"
        ],
        "additionalProperties": false
    },
    "LivroArquetipoDadosDto": {
        "type": "object",
        "properties": {
            "nome": {
                "type": "string"
            },
            "citacao": {
                "type": "array",
                "items": {
                    "oneOf": [
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        }
                    ]
                }
            },
            "atributosBonus": {
                "type": "array",
                "items": {
                    "oneOf": [
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        }
                    ]
                }
            }
        },
        "required": [
            "nome",
            "citacao",
            "atributosBonus"
        ],
        "additionalProperties": false
    },
    "LivroSubclasseDadosDto": {
        "type": "object",
        "properties": {
            "nome": {
                "type": "string"
            },
            "classe": {
                "type": "string"
            },
            "citacao": {
                "type": "array",
                "items": {
                    "oneOf": [
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        }
                    ]
                }
            },
            "custos": {
                "type": "array",
                "items": {
                    "type": "array",
                    "items": {
                        "oneOf": [
                            {
                                "type": "object",
                                "additionalProperties": true
                            },
                            {
                                "type": "object",
                                "additionalProperties": true
                            },
                            {
                                "type": "object",
                                "additionalProperties": true
                            },
                            {
                                "type": "object",
                                "additionalProperties": true
                            },
                            {
                                "type": "object",
                                "additionalProperties": true
                            },
                            {
                                "type": "object",
                                "additionalProperties": true
                            }
                        ]
                    }
                }
            },
            "saude": {
                "$ref": "#/components/schemas/LivroSaudeRecursosDto"
            },
            "progressao": {
                "$ref": "#/components/schemas/LivroSaudeRecursosDto"
            },
            "atributosBonus": {
                "type": "array",
                "items": {
                    "oneOf": [
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        }
                    ]
                }
            }
        },
        "required": [
            "nome",
            "classe",
            "citacao",
            "custos",
            "saude",
            "progressao",
            "atributosBonus"
        ],
        "additionalProperties": false
    },
    "LivroOrigensDadosDto": {
        "type": "object",
        "properties": {
            "cabecalho": {
                "type": "array",
                "items": {
                    "type": "array",
                    "items": {
                        "oneOf": [
                            {
                                "type": "object",
                                "additionalProperties": true
                            },
                            {
                                "type": "object",
                                "additionalProperties": true
                            },
                            {
                                "type": "object",
                                "additionalProperties": true
                            },
                            {
                                "type": "object",
                                "additionalProperties": true
                            },
                            {
                                "type": "object",
                                "additionalProperties": true
                            },
                            {
                                "type": "object",
                                "additionalProperties": true
                            }
                        ]
                    }
                }
            },
            "linhas": {
                "type": "array",
                "items": {
                    "type": "array",
                    "items": {
                        "type": "array",
                        "items": {
                            "oneOf": [
                                {
                                    "type": "object",
                                    "additionalProperties": true
                                },
                                {
                                    "type": "object",
                                    "additionalProperties": true
                                },
                                {
                                    "type": "object",
                                    "additionalProperties": true
                                },
                                {
                                    "type": "object",
                                    "additionalProperties": true
                                },
                                {
                                    "type": "object",
                                    "additionalProperties": true
                                },
                                {
                                    "type": "object",
                                    "additionalProperties": true
                                }
                            ]
                        }
                    }
                }
            }
        },
        "required": [
            "cabecalho",
            "linhas"
        ],
        "additionalProperties": false,
        "description": "Container de origens (a tabela de origens do livro)."
    },
    "LivroOrigemDadosDto": {
        "type": "object",
        "properties": {
            "nome": {
                "type": "string"
            },
            "citacao": {
                "type": "array",
                "items": {
                    "oneOf": [
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        }
                    ]
                }
            },
            "formacao": {
                "type": "array",
                "items": {
                    "oneOf": [
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        }
                    ]
                }
            },
            "especialidade": {
                "type": "array",
                "items": {
                    "oneOf": [
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        }
                    ]
                }
            },
            "saberCampo": {
                "type": "array",
                "items": {
                    "oneOf": [
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        }
                    ]
                }
            }
        },
        "required": [
            "nome",
            "citacao",
            "formacao",
            "especialidade",
            "saberCampo"
        ],
        "additionalProperties": false
    },
    "LivroTermosDadosDto": {
        "type": "object",
        "properties": {
            "variante": {
                "type": "string",
                "enum": [
                    "atributos",
                    "maestrias",
                    "penalidades",
                    "verbetes"
                ]
            }
        },
        "required": [
            "variante"
        ],
        "additionalProperties": false
    },
    "LivroTermoDadosDto": {
        "type": "object",
        "properties": {
            "nome": {
                "type": "string"
            },
            "numero": {
                "type": "number"
            },
            "rotulo": {
                "type": "string"
            },
            "descricao": {
                "type": "array",
                "items": {
                    "oneOf": [
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        }
                    ]
                }
            }
        },
        "required": [
            "nome",
            "descricao"
        ],
        "additionalProperties": false
    },
    "LivroEquipamentosDadosDto": {
        "type": "object",
        "properties": {
            "categoria": {
                "type": "string"
            }
        },
        "required": [
            "categoria"
        ],
        "additionalProperties": false
    },
    "LivroEquipamentoDadosDto": {
        "type": "object",
        "properties": {
            "nome": {
                "type": "string"
            },
            "custo": {
                "type": "array",
                "items": {
                    "oneOf": [
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        }
                    ]
                }
            },
            "descricao": {
                "type": "array",
                "items": {
                    "oneOf": [
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        }
                    ]
                }
            },
            "peso": {
                "type": "array",
                "items": {
                    "oneOf": [
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        }
                    ]
                }
            },
            "porte": {
                "type": "array",
                "items": {
                    "oneOf": [
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        }
                    ]
                }
            },
            "danos": {
                "type": "array",
                "items": {
                    "type": "object",
                    "additionalProperties": true
                }
            },
            "especificacoes": {
                "type": "array",
                "items": {
                    "oneOf": [
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        }
                    ]
                }
            },
            "duracao": {
                "type": "array",
                "items": {
                    "oneOf": [
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        }
                    ]
                }
            }
        },
        "required": [
            "nome",
            "custo",
            "descricao",
            "peso",
            "danos"
        ],
        "additionalProperties": false
    },
    "LivroModificacoesDadosDto": {
        "type": "object",
        "properties": {
            "categoria": {
                "type": "string",
                "description": "Categoria de Equipamentos a que a tabela pertence (ex.: \"Corpo a Corpo\")."
            },
            "nota": {
                "type": "array",
                "items": {
                    "oneOf": [
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        }
                    ]
                }
            }
        },
        "required": [
            "categoria"
        ],
        "additionalProperties": false
    },
    "LivroModificacaoDadosDto": {
        "type": "object",
        "properties": {
            "nome": {
                "type": "string"
            },
            "empilhamento": {
                "type": "string"
            },
            "efeito": {
                "type": "array",
                "items": {
                    "oneOf": [
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        }
                    ]
                }
            },
            "bloqueia": {
                "type": "array",
                "items": {
                    "oneOf": [
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        }
                    ]
                }
            }
        },
        "required": [
            "nome",
            "empilhamento",
            "efeito",
            "bloqueia"
        ],
        "additionalProperties": false
    },
    "LivroAmplificadorDadosDto": {
        "type": "object",
        "properties": {
            "nome": {
                "type": "string"
            },
            "empilhamento": {
                "type": "string"
            },
            "efeito": {
                "type": "array",
                "items": {
                    "oneOf": [
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        }
                    ]
                }
            }
        },
        "required": [
            "nome",
            "empilhamento",
            "efeito"
        ],
        "additionalProperties": false
    },
    "LivroModulosDadosDto": {
        "type": "object",
        "properties": {
            "modulos": {
                "type": "array",
                "items": {
                    "type": "object",
                    "additionalProperties": true
                }
            }
        },
        "required": [
            "modulos"
        ],
        "additionalProperties": false
    },
    "LivroNiveisAmeacaDadosDto": {
        "type": "object",
        "properties": {
            "niveis": {
                "type": "array",
                "items": {
                    "type": "object",
                    "additionalProperties": true
                }
            }
        },
        "required": [
            "niveis"
        ],
        "additionalProperties": false
    },
    "LivroFichaCriaturaDadosDto": {
        "type": "object",
        "properties": {
            "nome": {
                "type": "string"
            },
            "identidade": {
                "type": "array",
                "items": {
                    "type": "object",
                    "additionalProperties": true
                }
            },
            "atributos": {
                "type": "array",
                "items": {
                    "type": "object",
                    "additionalProperties": true
                }
            },
            "vidaMaxima": {
                "type": "string"
            },
            "defesaBase": {
                "type": "string"
            },
            "resistencias": {
                "type": "array",
                "items": {
                    "oneOf": [
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        }
                    ]
                }
            },
            "fraquezas": {
                "type": "array",
                "items": {
                    "oneOf": [
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        }
                    ]
                }
            },
            "regeneracao": {
                "type": "array",
                "items": {
                    "oneOf": [
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        }
                    ]
                }
            },
            "porte": {
                "type": "array",
                "items": {
                    "oneOf": [
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        }
                    ]
                }
            },
            "deslocamento": {
                "type": "array",
                "items": {
                    "oneOf": [
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        }
                    ]
                }
            },
            "cadencia": {
                "type": "string"
            },
            "ataques": {
                "type": "array",
                "items": {
                    "type": "object",
                    "additionalProperties": true
                }
            }
        },
        "required": [
            "nome",
            "identidade",
            "atributos",
            "vidaMaxima",
            "defesaBase",
            "resistencias",
            "fraquezas",
            "regeneracao",
            "porte",
            "deslocamento",
            "cadencia",
            "ataques"
        ],
        "additionalProperties": false
    },
    "LivroHabilidadeCriaturaDadosDto": {
        "type": "object",
        "properties": {
            "nome": {
                "type": "string"
            },
            "categoria": {
                "type": "string",
                "enum": [
                    "PASSIVA",
                    "ATIVA",
                    "DE GATILHO"
                ]
            },
            "trechos": {
                "type": "array",
                "items": {
                    "oneOf": [
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        }
                    ]
                }
            },
            "rotulo": {
                "type": "string",
                "description": "Cabeçalho original, para manter a escrita e a pontuação do livro."
            }
        },
        "required": [
            "nome",
            "categoria",
            "trechos",
            "rotulo"
        ],
        "additionalProperties": false
    },
    "LivroRoteiroDadosDto": {
        "type": "object",
        "properties": {
            "etapas": {
                "type": "array",
                "items": {
                    "type": "object",
                    "additionalProperties": true
                }
            },
            "introducaoQuantidade": {
                "type": "number"
            },
            "conclusaoQuantidade": {
                "type": "number"
            }
        },
        "required": [
            "etapas",
            "introducaoQuantidade",
            "conclusaoQuantidade"
        ],
        "additionalProperties": false,
        "description": "Roteiro: lista numerada de etapas. As peças filhas, em ordem, são: as primeiras\n`introducaoQuantidade` (antes das etapas), o corpo e as últimas `conclusaoQuantidade` (depois)."
    },
    "LivroFaixasDadosDto": {
        "type": "object",
        "properties": {
            "itens": {
                "type": "array",
                "items": {
                    "type": "object",
                    "additionalProperties": true
                }
            }
        },
        "required": [
            "itens"
        ],
        "additionalProperties": false,
        "description": "Tabela de uma linha do Deslocamento: cada faixa traz a condição e o valor em destaque."
    },
    "LivroGradeReferenciaItemDto": {
        "type": "object",
        "properties": {
            "rotulo": {
                "type": "string"
            },
            "conteudo": {
                "type": "array",
                "items": {
                    "oneOf": [
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        }
                    ]
                }
            },
            "nota": {
                "type": "string"
            },
            "variante": {
                "type": "string",
                "enum": [
                    "vida",
                    "energia"
                ]
            }
        },
        "required": [
            "rotulo",
            "conteudo"
        ],
        "additionalProperties": false,
        "description": "Item de uma grade de referência (cartões de Saúde, Alcances, Afinidade)."
    },
    "LivroAberturaDadosDto": {
        "type": "object",
        "properties": {
            "titulo": {
                "type": "string"
            },
            "trechos": {
                "type": "array",
                "items": {
                    "oneOf": [
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        }
                    ]
                }
            },
            "selo": {
                "type": "string",
                "description": "Selo de versão da capa (ex.: \"VERSÃO 4.1.4\"); só os livros que o exibem o têm."
            }
        },
        "required": [
            "titulo",
            "trechos"
        ],
        "additionalProperties": false,
        "description": "Registro oficial em itálico que abre cada livro."
    },
    "LivroGenericoDadosDto": {
        "type": "object",
        "properties": {
            "motivo": {
                "type": "string"
            },
            "trechos": {
                "type": "array",
                "items": {
                    "oneOf": [
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        }
                    ]
                }
            }
        },
        "required": [
            "motivo",
            "trechos"
        ],
        "additionalProperties": false,
        "description": "Reserva do importador: conteúdo que não casou com nenhum tipo, sem perder o texto."
    },
    "LivroPecaDto": {
        "type": "object",
        "properties": {
            "identificador": {
                "type": "string"
            },
            "ancora": {
                "type": "string"
            },
            "tipo": {
                "type": "object",
                "additionalProperties": true
            },
            "ordem": {
                "type": "number"
            },
            "dados": {
                "type": "object",
                "additionalProperties": true
            },
            "filhos": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/LivroPecaDto"
                }
            }
        },
        "required": [
            "identificador",
            "ancora",
            "tipo",
            "ordem",
            "dados",
            "filhos"
        ],
        "additionalProperties": false,
        "description": "Peça de um livro: nó da árvore, na cópia de trabalho (`regra_peca`) e na fotografia\n(`livro_versao.conteudo`). `ancora` é única por livro quando existe (nem toda peça é linkável,\npor isso `null` é válido). `ordem` é a posição entre irmãs."
    },
    "LivroVersaoConteudoDto": {
        "type": "object",
        "properties": {
            "formato": {
                "type": "number"
            },
            "codigo": {
                "type": "string"
            },
            "titulo": {
                "type": "string"
            },
            "subtitulo": {
                "type": "string"
            },
            "numero": {
                "type": "string",
                "description": "Número editorial da versão (ex.: `4.1.4`)."
            },
            "pecas": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/LivroPecaDto"
                }
            },
            "ancorasAntigas": {
                "type": "object",
                "additionalProperties": true,
                "description": "Âncoras que peças já tiveram e hoje levam a outra âncora (`antiga → atual`), para o link e a\nURL publicados antes da renomeação continuarem valendo. Ausente quando não há nenhuma."
            }
        },
        "required": [
            "formato",
            "codigo",
            "titulo",
            "subtitulo",
            "numero",
            "pecas"
        ],
        "additionalProperties": false,
        "description": "Conteúdo de uma fotografia (`livro_versao.conteudo`): o livro inteiro congelado, com o\n`identificador` de cada peça. `formato` é a versão deste contrato."
    },
    "LivroArvoreValidarDto": {
        "type": "object",
        "properties": {
            "pecas": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/LivroPecaDto"
                }
            },
            "modo": {
                "type": "string",
                "enum": [
                    "trabalho",
                    "fotografia"
                ],
                "description": "`trabalho`: links resolvem por `identificador`. `fotografia`: links resolvem por `ancora`."
            }
        },
        "required": [
            "pecas",
            "modo"
        ],
        "additionalProperties": false,
        "description": "Entrada do validador: a árvore e se ela é a cópia de trabalho ou uma fotografia."
    },
    "LivroPendenciaDto": {
        "type": "object",
        "properties": {
            "codigo": {
                "type": "string",
                "enum": [
                    "IDENTIFICADOR_DUPLICADO",
                    "ANCORA_DUPLICADA",
                    "FILHO_NAO_PERMITIDO",
                    "DADOS_INVALIDOS",
                    "LINK_INEXISTENTE",
                    "LINK_SEM_IDENTIFICADOR",
                    "CONTEUDO_INCOMPLETO"
                ]
            },
            "gravidade": {
                "type": "string",
                "enum": [
                    "ESTRUTURAL",
                    "CONTEUDO"
                ]
            },
            "identificador": {
                "type": "string"
            },
            "caminho": {
                "type": "array",
                "items": {
                    "type": "string"
                },
                "description": "Títulos das peças ancestrais até a peça (a própria incluída), para exibir \"onde\"."
            },
            "mensagem": {
                "type": "string"
            }
        },
        "required": [
            "codigo",
            "gravidade",
            "identificador",
            "caminho",
            "mensagem"
        ],
        "additionalProperties": false,
        "description": "Uma pendência encontrada na árvore, apontando a peça e o caminho legível até ela."
    },
    "LivroPublicacaoResumoDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "numero": {
                "type": "string"
            },
            "publicacaoData": {
                "type": "string"
            },
            "nota": {
                "type": "string"
            }
        },
        "required": [
            "id",
            "numero",
            "publicacaoData",
            "nota"
        ],
        "additionalProperties": false,
        "description": "Metadados públicos de uma publicação oficial, sem autoria interna."
    },
    "LivroMudancasPublicadasRecuperarDto": {
        "type": "object",
        "properties": {
            "codigo": {
                "type": "string"
            },
            "origemId": {
                "type": "number"
            }
        },
        "required": [
            "codigo"
        ],
        "additionalProperties": false
    },
    "LivroMudancaPublicadaDto": {
        "type": "object",
        "properties": {
            "identificador": {
                "type": "string"
            },
            "situacao": {
                "type": "string",
                "enum": [
                    "NOVA",
                    "REMOVIDA",
                    "ALTERADA",
                    "MOVIDA"
                ]
            },
            "caminho": {
                "type": "array",
                "items": {
                    "type": "string"
                }
            },
            "caminhoAnterior": {
                "type": "array",
                "items": {
                    "type": "string"
                }
            },
            "antesMarkdown": {
                "type": "string"
            },
            "depoisMarkdown": {
                "type": "string"
            },
            "ancoraAtual": {
                "type": "string"
            },
            "campos": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/LivroCampoAlteradoDto"
                }
            },
            "posicao": {
                "$ref": "#/components/schemas/LivroPosicaoMudancaDto",
                "description": "Localização e ordem antes/depois, inclusive movimento entre irmãs."
            }
        },
        "required": [
            "identificador",
            "situacao",
            "caminho",
            "caminhoAnterior",
            "antesMarkdown",
            "depoisMarkdown",
            "ancoraAtual",
            "campos"
        ],
        "additionalProperties": false,
        "description": "Uma peça afetada; alteração e movimento compartilham a mesma entrada."
    },
    "LivroMudancasPublicadasDto": {
        "type": "object",
        "properties": {
            "codigo": {
                "type": "string"
            },
            "titulo": {
                "type": "string"
            },
            "publicacoes": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/LivroPublicacaoResumoDto"
                },
                "description": "Mais recente primeiro; número editorial pode se repetir."
            },
            "origem": {
                "$ref": "#/components/schemas/LivroPublicacaoResumoDto"
            },
            "atual": {
                "$ref": "#/components/schemas/LivroPublicacaoResumoDto"
            },
            "notas": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/LivroPublicacaoResumoDto"
                },
                "description": "Notas após a origem até a atual, em ordem cronológica."
            },
            "mudancas": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/LivroMudancaPublicadaDto"
                }
            }
        },
        "required": [
            "codigo",
            "titulo",
            "publicacoes",
            "origem",
            "atual",
            "notas",
            "mudancas"
        ],
        "additionalProperties": false
    },
    "LivroRecuperacaoLinhaDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "created_date": {
                "type": "string"
            },
            "updated_date": {
                "type": "string"
            },
            "is_deleted": {
                "type": "boolean"
            },
            "deleted_date": {
                "type": "string"
            },
            "codigo": {
                "type": "string"
            },
            "titulo": {
                "type": "string"
            },
            "ordem": {
                "type": "number"
            }
        },
        "required": [
            "id",
            "created_date",
            "updated_date",
            "is_deleted",
            "deleted_date",
            "codigo",
            "titulo",
            "ordem"
        ],
        "additionalProperties": false,
        "description": "Registro local completo; nunca transportado pela API pública."
    },
    "LivroPecaRecuperacaoLinhaDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "created_date": {
                "type": "string"
            },
            "updated_date": {
                "type": "string"
            },
            "is_deleted": {
                "type": "boolean"
            },
            "deleted_date": {
                "type": "string"
            },
            "livro_id": {
                "type": "number"
            },
            "peca_pai_id": {
                "type": "number"
            },
            "tipo_regra_peca_id": {
                "type": "number"
            },
            "identificador": {
                "type": "string"
            },
            "ancora": {
                "type": "string"
            },
            "ordem": {
                "type": "number"
            },
            "dados": {
                "oneOf": [
                    {
                        "$ref": "#/components/schemas/LivroSecaoDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroTextoDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroListaDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroTabelaDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroHabilidadeDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroClasseDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroArquetipoDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroSubclasseDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroOrigensDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroOrigemDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroTermosDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroTermoDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroEquipamentosDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroEquipamentoDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroModificacoesDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroModificacaoDadosDto"
                    },
                    {
                        "type": "object",
                        "additionalProperties": true
                    },
                    {
                        "$ref": "#/components/schemas/LivroAmplificadorDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroModulosDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroNiveisAmeacaDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroFichaCriaturaDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroHabilidadeCriaturaDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroRoteiroDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroFaixasDadosDto"
                    },
                    {
                        "type": "object",
                        "additionalProperties": true
                    },
                    {
                        "type": "object",
                        "additionalProperties": true
                    },
                    {
                        "$ref": "#/components/schemas/LivroAberturaDadosDto"
                    },
                    {
                        "$ref": "#/components/schemas/LivroGenericoDadosDto"
                    }
                ]
            },
            "revisao": {
                "type": "number"
            }
        },
        "required": [
            "id",
            "created_date",
            "updated_date",
            "is_deleted",
            "deleted_date",
            "livro_id",
            "peca_pai_id",
            "tipo_regra_peca_id",
            "identificador",
            "ancora",
            "ordem",
            "dados",
            "revisao"
        ],
        "additionalProperties": false
    },
    "LivroAncoraRecuperacaoLinhaDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "created_date": {
                "type": "string"
            },
            "updated_date": {
                "type": "string"
            },
            "is_deleted": {
                "type": "boolean"
            },
            "deleted_date": {
                "type": "string"
            },
            "livro_id": {
                "type": "number"
            },
            "regra_peca_id": {
                "type": "number"
            },
            "ancora": {
                "type": "string"
            }
        },
        "required": [
            "id",
            "created_date",
            "updated_date",
            "is_deleted",
            "deleted_date",
            "livro_id",
            "regra_peca_id",
            "ancora"
        ],
        "additionalProperties": false
    },
    "LivroVersaoRecuperacaoLinhaDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "created_date": {
                "type": "string"
            },
            "updated_date": {
                "type": "string"
            },
            "is_deleted": {
                "type": "boolean"
            },
            "deleted_date": {
                "type": "string"
            },
            "livro_id": {
                "type": "number"
            },
            "tipo_livro_versao_situacao_id": {
                "type": "number"
            },
            "numero": {
                "type": "string"
            },
            "formato": {
                "type": "number"
            },
            "conteudo": {
                "$ref": "#/components/schemas/LivroVersaoConteudoDto"
            },
            "publicacao_data": {
                "type": "string"
            },
            "usuario_id": {
                "type": "number"
            },
            "nota": {
                "type": "string"
            }
        },
        "required": [
            "id",
            "created_date",
            "updated_date",
            "is_deleted",
            "deleted_date",
            "livro_id",
            "tipo_livro_versao_situacao_id",
            "numero",
            "formato",
            "conteudo",
            "publicacao_data",
            "usuario_id",
            "nota"
        ],
        "additionalProperties": false
    },
    "LivroRecuperacaoEstadoDto": {
        "type": "object",
        "properties": {
            "codigo": {
                "type": "string"
            },
            "livro": {
                "$ref": "#/components/schemas/LivroRecuperacaoLinhaDto"
            },
            "pecas": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/LivroPecaRecuperacaoLinhaDto"
                }
            },
            "ancoras": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/LivroAncoraRecuperacaoLinhaDto"
                }
            },
            "versoes": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/LivroVersaoRecuperacaoLinhaDto"
                }
            }
        },
        "required": [
            "codigo",
            "livro",
            "pecas",
            "ancoras",
            "versoes"
        ],
        "additionalProperties": false
    },
    "LivroRecuperacaoAlvoDto": {
        "type": "object",
        "properties": {
            "host": {
                "type": "string"
            },
            "porta": {
                "type": "number"
            },
            "nome": {
                "type": "string"
            },
            "sistemaIdentificador": {
                "type": "string"
            },
            "bancoOid": {
                "type": "number"
            }
        },
        "required": [
            "host",
            "porta",
            "nome",
            "sistemaIdentificador",
            "bancoOid"
        ],
        "additionalProperties": false
    },
    "LivroRecuperacaoDto": {
        "type": "object",
        "properties": {
            "formato": {
                "type": "number"
            },
            "criacaoData": {
                "type": "string"
            },
            "alvo": {
                "$ref": "#/components/schemas/LivroRecuperacaoAlvoDto"
            },
            "estados": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/LivroRecuperacaoEstadoDto"
                }
            },
            "sha256": {
                "type": "string"
            }
        },
        "required": [
            "formato",
            "criacaoData",
            "alvo",
            "estados",
            "sha256"
        ],
        "additionalProperties": false
    },
    "LivroAdministradorRecuperarDto": {
        "type": "object",
        "properties": {
            "usuarioId": {
                "type": "number"
            }
        },
        "required": [
            "usuarioId"
        ],
        "additionalProperties": false,
        "description": "Quem vai constar como autor, conferido como administrador."
    },
    "LivroRecuperacaoEstadoRecuperarDto": {
        "type": "object",
        "properties": {
            "codigo": {
                "type": "string"
            }
        },
        "required": [
            "codigo"
        ],
        "additionalProperties": false,
        "description": "O estado lógico de um livro antes de ser trocado."
    },
    "LivroAncorasDesativarDto": {
        "type": "object",
        "properties": {
            "livroId": {
                "type": "number"
            }
        },
        "required": [
            "livroId"
        ],
        "additionalProperties": false,
        "description": "As âncoras antigas de um livro, que saem antes da troca."
    },
    "LivroPecasDesativarDto": {
        "type": "object",
        "properties": {
            "livroId": {
                "type": "number"
            }
        },
        "required": [
            "livroId"
        ],
        "additionalProperties": false,
        "description": "As peças de um livro, que saem antes da troca."
    },
    "LivroVersoesDesativarDto": {
        "type": "object",
        "properties": {
            "livroId": {
                "type": "number"
            }
        },
        "required": [
            "livroId"
        ],
        "additionalProperties": false,
        "description": "As fotografias de um livro, que saem antes da troca."
    },
    "LivroDesativarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "O livro que a recuperação tira por não existir antes."
    },
    "LivroTituloOrdemAlterarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "titulo": {
                "type": "string"
            },
            "ordem": {
                "type": "number"
            }
        },
        "required": [
            "id",
            "titulo",
            "ordem"
        ],
        "additionalProperties": false,
        "description": "O título e a posição de um livro."
    },
    "LivroReviverDto": {
        "type": "object",
        "properties": {
            "codigo": {
                "type": "string"
            }
        },
        "required": [
            "codigo"
        ],
        "additionalProperties": false,
        "description": "O livro excluído que o pacote traz de volta."
    },
    "LivroPecaIdentificadorConferirDto": {
        "type": "object",
        "properties": {
            "identificador": {
                "type": "string"
            }
        },
        "required": [
            "identificador"
        ],
        "additionalProperties": false,
        "description": "Em que livro um identificador de peça já está."
    },
    "LivroPecaGravarDto": {
        "type": "object",
        "properties": {
            "livroId": {
                "type": "number"
            },
            "pecaPaiId": {
                "type": "number"
            },
            "peca": {
                "$ref": "#/components/schemas/LivroPecaDto"
            }
        },
        "required": [
            "livroId",
            "pecaPaiId",
            "peca"
        ],
        "additionalProperties": false,
        "description": "Uma peça do pacote, no lugar que ela ocupa."
    },
    "LivroPublicacaoGravarDto": {
        "type": "object",
        "properties": {
            "livroId": {
                "type": "number"
            },
            "item": {
                "$ref": "#/components/schemas/LivroPacoteItemDto"
            },
            "usuarioId": {
                "type": "number"
            }
        },
        "required": [
            "livroId",
            "item",
            "usuarioId"
        ],
        "additionalProperties": false,
        "description": "A publicação do pacote, gravada como veio."
    },
    "PaginaCadernoSemLugarCriarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "titulo": {
                "type": "string"
            },
            "compartilhada": {
                "type": "boolean"
            }
        },
        "required": [
            "campanhaId",
            "titulo",
            "compartilhada"
        ],
        "additionalProperties": false,
        "description": "O \"+ Página\" do quadro: a página nasce sem lugar; `compartilhada` a faz do esquadrão."
    },
    "PaginaCadernoEsquadraoRecuperarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Entrada da recuperação de uma página do esquadrão."
    },
    "PaginaCadernoConteudoValidarDto": {
        "type": "object",
        "properties": {
            "titulo": {
                "type": "string"
            },
            "conteudoMarkdown": {
                "type": "string"
            }
        },
        "required": [
            "titulo",
            "conteudoMarkdown"
        ],
        "additionalProperties": false,
        "description": "Título e texto como chegaram."
    },
    "PaginaCadernoConteudoValidadoDto": {
        "type": "object",
        "properties": {
            "titulo": {
                "type": "string"
            },
            "conteudoMarkdown": {
                "type": "string"
            }
        },
        "required": [
            "titulo",
            "conteudoMarkdown"
        ],
        "additionalProperties": false,
        "description": "Título e texto prontos para gravar."
    },
    "PaginaCadernoVersaoValidarDto": {
        "type": "object",
        "properties": {
            "updatedDate": {
                "type": "string"
            }
        },
        "additionalProperties": false,
        "description": "A versão que o cliente diz ter editado."
    },
    "BuscaCampanhaFontesListarDto": {
        "type": "object",
        "properties": {
            "papel": {
                "type": "string",
                "enum": [
                    "MESTRE",
                    "JOGADOR",
                    "ESPECTADOR"
                ]
            }
        },
        "required": [
            "papel"
        ],
        "additionalProperties": false,
        "description": "O papel de quem busca, que decide as fontes liberadas."
    },
    "PaginaCadernoEstadoMontarDto": {
        "type": "object",
        "properties": {
            "titulo": {
                "type": "string"
            },
            "conteudoMarkdown": {
                "type": "string"
            },
            "estado": {
                "type": "string"
            }
        },
        "required": [
            "titulo",
            "conteudoMarkdown"
        ],
        "additionalProperties": false,
        "description": "O que monta o documento colaborativo de uma privada que vai ao esquadrão."
    },
    "PaginaCadernoAtualizacaoDecodificarDto": {
        "type": "object",
        "properties": {
            "atualizacao": {
                "type": "string"
            }
        },
        "required": [
            "atualizacao"
        ],
        "additionalProperties": false,
        "description": "Uma atualização colaborativa em base64."
    },
    "PaginaCadernoAutoriaValidarDto": {
        "type": "object",
        "properties": {
            "usuarioAutorId": {
                "type": "number"
            }
        },
        "required": [
            "usuarioAutorId"
        ],
        "additionalProperties": false,
        "description": "O autor gravado, para conferir contra quem pede."
    },
    "PaginaCadernoMapearDto": {
        "type": "object",
        "properties": {
            "pagina": {
                "type": "object",
                "additionalProperties": true
            },
            "somenteLeitura": {
                "type": "boolean"
            }
        },
        "required": [
            "pagina",
            "somenteLeitura"
        ],
        "additionalProperties": false,
        "description": "A página gravada e se quem a recebe só a lê."
    },
    "PaginaCadernoCompartilharDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "titulo": {
                "type": "string"
            },
            "conteudoMarkdown": {
                "type": "string"
            },
            "estado": {
                "type": "string"
            },
            "updatedDate": {
                "type": "string"
            }
        },
        "required": [
            "id",
            "titulo",
            "conteudoMarkdown"
        ],
        "additionalProperties": false,
        "description": "O que é preciso para uma privada passar ao esquadrão."
    },
    "PaginaCadernoCompartilhamentoGravarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "conteudoMarkdown": {
                "type": "string"
            },
            "updatedDate": {
                "type": "string"
            },
            "estadoColaborativo": {
                "type": "object",
                "additionalProperties": true
            }
        },
        "required": [
            "id",
            "conteudoMarkdown",
            "updatedDate",
            "estadoColaborativo"
        ],
        "additionalProperties": false,
        "description": "O compartilhamento já conferido, pronto para gravar."
    },
    "PaginaCadernoEsquadraoCriarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "titulo": {
                "type": "string"
            }
        },
        "required": [
            "campanhaId",
            "titulo"
        ],
        "additionalProperties": false,
        "description": "Entrada da criação de uma página colaborativa do Esquadrão."
    },
    "PaginaCadernoEsquadraoAlterarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "atualizacao": {
                "type": "string"
            },
            "titulo": {
                "type": "string"
            },
            "conteudoMarkdown": {
                "type": "string"
            }
        },
        "required": [
            "id",
            "atualizacao",
            "titulo",
            "conteudoMarkdown"
        ],
        "additionalProperties": false,
        "description": "Entrada de uma atualização CRDT serializada em base64."
    },
    "PaginaCadernoEsquadraoEstadoDto": {
        "type": "object",
        "properties": {
            "pagina": {
                "$ref": "#/components/schemas/PaginaCadernoDto"
            },
            "estado": {
                "type": "string"
            }
        },
        "required": [
            "pagina",
            "estado"
        ],
        "additionalProperties": false,
        "description": "Estado inicial de uma página colaborativa, com snapshot serializado em base64."
    },
    "PaginaCadernoEsquadraoAlteradaDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "paginaId": {
                "type": "number"
            },
            "atualizacao": {
                "type": "string"
            },
            "pagina": {
                "$ref": "#/components/schemas/PaginaCadernoResumoDto"
            }
        },
        "required": [
            "campanhaId",
            "paginaId",
            "atualizacao",
            "pagina"
        ],
        "additionalProperties": false,
        "description": "Evento emitido depois de uma atualização colaborativa persistida."
    },
    "PaginaCadernoEsquadraoPresencaDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "paginaId": {
                "type": "number"
            },
            "atualizacao": {
                "type": "string"
            }
        },
        "required": [
            "campanhaId",
            "paginaId",
            "atualizacao"
        ],
        "additionalProperties": false,
        "description": "Presença efêmera (y-protocols/awareness: cursor, seleção e identidade de quem está editando).\nValue-object retransmitido bruto pelo gateway — nunca persistido nem indexado (P-039); mesmo\nformato de ida (cliente → servidor) e volta (servidor → demais clientes da sala)."
    },
    "PaginaCadernoCriarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "titulo": {
                "type": "string"
            },
            "conteudoMarkdown": {
                "type": "string"
            }
        },
        "required": [
            "campanhaId",
            "titulo",
            "conteudoMarkdown"
        ],
        "additionalProperties": false,
        "description": "Entrada da criação de uma página no caderno do usuário autenticado."
    },
    "PaginaCadernoAlterarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "titulo": {
                "type": "string"
            },
            "conteudoMarkdown": {
                "type": "string"
            },
            "updatedDate": {
                "type": "string"
            }
        },
        "required": [
            "id",
            "titulo",
            "conteudoMarkdown",
            "updatedDate"
        ],
        "additionalProperties": false,
        "description": "Entrada da alteração com a versão otimista que o cliente editou."
    },
    "PaginaCadernoPrivacidadeAlterarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "privado": {
                "type": "boolean"
            },
            "estado": {
                "type": "string"
            },
            "updatedDate": {
                "type": "string"
            }
        },
        "required": [
            "id",
            "privado"
        ],
        "additionalProperties": false,
        "description": "Entrada de \"Só eu vejo\" numa página: `privado` a tira do esquadrão para quem pede; o contrário a\ncompartilha. Ao compartilhar, `updatedDate` diz de que versão salva o cliente partiu e, se a página\ntem texto, `estado` leva o documento Yjs dela em base64."
    },
    "PaginaCadernoPrivacidadeAlteradaDto": {
        "type": "object",
        "properties": {
            "pagina": {
                "$ref": "#/components/schemas/PaginaCadernoDto"
            }
        },
        "required": [
            "pagina"
        ],
        "additionalProperties": false,
        "description": "Saída de \"Só eu vejo\"."
    },
    "PaginaCadernoRecuperarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Entrada da recuperação individual de uma página."
    },
    "PaginaCadernoExcluirDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Entrada da exclusão lógica de uma página."
    },
    "PaginaCadernoListarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId"
        ],
        "additionalProperties": false,
        "description": "Entrada da listagem do caderno do usuário autenticado."
    },
    "PaginaCadernoMembroListarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "usuarioId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId",
            "usuarioId"
        ],
        "additionalProperties": false,
        "description": "Entrada da listagem de um caderno de jogador pelo mestre."
    },
    "PaginaCadernoResumoDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "campanhaId": {
                "type": "number"
            },
            "usuarioAutorId": {
                "type": "number"
            },
            "autorNome": {
                "type": "string"
            },
            "tipo": {
                "type": "string",
                "enum": [
                    "PRIVADA",
                    "ESQUADRAO"
                ]
            },
            "titulo": {
                "type": "string"
            },
            "updatedDate": {
                "type": "string"
            }
        },
        "required": [
            "id",
            "campanhaId",
            "usuarioAutorId",
            "autorNome",
            "tipo",
            "titulo",
            "updatedDate"
        ],
        "additionalProperties": false,
        "description": "Item enxuto da lista de páginas de um caderno."
    },
    "PaginaCadernoDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "campanhaId": {
                "type": "number"
            },
            "usuarioAutorId": {
                "type": "number"
            },
            "autorNome": {
                "type": "string"
            },
            "tipo": {
                "type": "string",
                "enum": [
                    "PRIVADA",
                    "ESQUADRAO"
                ]
            },
            "titulo": {
                "type": "string"
            },
            "conteudoMarkdown": {
                "type": "string"
            },
            "somenteLeitura": {
                "type": "boolean"
            },
            "createdDate": {
                "type": "string"
            },
            "updatedDate": {
                "type": "string"
            }
        },
        "required": [
            "id",
            "campanhaId",
            "usuarioAutorId",
            "autorNome",
            "tipo",
            "titulo",
            "conteudoMarkdown",
            "somenteLeitura",
            "createdDate",
            "updatedDate"
        ],
        "additionalProperties": false,
        "description": "Página completa já recortada pela permissão do solicitante."
    },
    "BuscaCampanhaDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "termo": {
                "type": "string"
            },
            "fontes": {
                "type": "array",
                "items": {
                    "type": "string",
                    "enum": [
                        "MEU_CADERNO",
                        "CADERNOS_JOGADORES",
                        "CADERNO_ESQUADRAO",
                        "MINHAS_FICHAS",
                        "FICHAS_CAMPANHA"
                    ]
                }
            },
            "pagina": {
                "type": "number"
            },
            "limite": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId",
            "termo"
        ],
        "additionalProperties": false,
        "description": "Consulta calculada da busca textual da campanha."
    },
    "BuscaCampanhaResultadoDto": {
        "type": "object",
        "properties": {
            "tipo": {
                "type": "string",
                "enum": [
                    "PAGINA_CADERNO",
                    "ANOTACAO_FICHA"
                ]
            },
            "id": {
                "type": "number"
            },
            "titulo": {
                "type": "string"
            },
            "trecho": {
                "type": "string"
            },
            "autorNome": {
                "type": "string"
            },
            "fichaNome": {
                "type": "string"
            },
            "updatedDate": {
                "type": "string"
            },
            "relevancia": {
                "type": "number"
            }
        },
        "required": [
            "tipo",
            "id",
            "titulo",
            "trecho",
            "autorNome",
            "updatedDate",
            "relevancia"
        ],
        "additionalProperties": false,
        "description": "Item normalizado que pode representar uma página ou anotações de ficha."
    },
    "PatchnoteResumoDto": {
        "type": "object",
        "properties": {
            "versao": {
                "type": "string"
            },
            "data": {
                "type": "string",
                "description": "Data de publicação da versão, `AAAA-MM-DD`."
            },
            "titulo": {
                "type": "string"
            }
        },
        "required": [
            "versao",
            "data",
            "titulo"
        ],
        "additionalProperties": false,
        "description": "Item do índice de versões — só o que a lista precisa, sem o texto da nota."
    },
    "PatchnoteRecuperarDto": {
        "type": "object",
        "properties": {
            "versao": {
                "type": "string"
            }
        },
        "required": [
            "versao"
        ],
        "additionalProperties": false,
        "description": "Entrada da recuperação de uma nota. Exceção declarada à regra `{ id: number }`: o patchnote não\ntem linha nem id, e a versão (`X.Y.Z`) é a chave natural — quem chega pela URL já a fornece."
    },
    "PatchnoteNotaCarregarDto": {
        "type": "object",
        "properties": {
            "versao": {
                "type": "string"
            }
        },
        "required": [
            "versao"
        ],
        "additionalProperties": false,
        "description": "A nota a ler do armazenamento, já conferida no índice."
    },
    "PatchnoteVersaoPublicadaAvaliarDto": {
        "type": "object",
        "properties": {
            "versao": {
                "type": "string"
            },
            "indice": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/PatchnoteResumoDto"
                }
            }
        },
        "required": [
            "versao",
            "indice"
        ],
        "additionalProperties": false,
        "description": "A versão pedida e o índice em que ela tem de estar."
    },
    "PatchnoteRecuperadoDto": {
        "type": "object",
        "properties": {
            "versao": {
                "type": "string"
            },
            "data": {
                "type": "string"
            },
            "titulo": {
                "type": "string"
            },
            "conteudoMarkdown": {
                "type": "string"
            }
        },
        "required": [
            "versao",
            "data",
            "titulo",
            "conteudoMarkdown"
        ],
        "additionalProperties": false,
        "description": "Saída da recuperação — a nota completa, com o Markdown para o leitor renderizar."
    },
    "PatchnoteCacheReiniciadoDto": {
        "type": "object",
        "properties": {
            "entradasRemovidas": {
                "type": "number"
            }
        },
        "required": [
            "entradasRemovidas"
        ],
        "additionalProperties": false,
        "description": "Saída do reinício do cache em memória dos patchnotes (pn-06) — só `ADMIN`. Sem DTO de entrada: a\noperação não recebe dados. `entradasRemovidas` conta o índice e cada nota que estavam em cache."
    },
    "QuadroLugarRecuperarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Um lugar pelo id."
    },
    "QuadroNotaRecuperarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Uma nota pelo id."
    },
    "QuadroFioRecuperarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Um fio pelo id."
    },
    "QuadroLugarFiosListarDto": {
        "type": "object",
        "properties": {
            "lugarId": {
                "type": "number"
            }
        },
        "required": [
            "lugarId"
        ],
        "additionalProperties": false,
        "description": "Os fios que tocam um lugar."
    },
    "QuadroLugarFiosExcluirDto": {
        "type": "object",
        "properties": {
            "lugarId": {
                "type": "number"
            }
        },
        "required": [
            "lugarId"
        ],
        "additionalProperties": false,
        "description": "Exclusão lógica dos fios que tocam um lugar."
    },
    "QuadroZonaRecuperarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Uma zona pelo id."
    },
    "QuadroCategoriaRecuperarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Uma categoria pelo id."
    },
    "QuadroTravarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "quadro": {
                "type": "string",
                "enum": [
                    "MESTRE",
                    "JOGADOR"
                ]
            }
        },
        "required": [
            "campanhaId",
            "quadro"
        ],
        "additionalProperties": false,
        "description": "Trava de um quadro até o fim da transação."
    },
    "QuadroRecursoContarDto": {
        "type": "object",
        "properties": {
            "recurso": {
                "type": "string",
                "enum": [
                    "LUGAR",
                    "FIO",
                    "ZONA",
                    "CATEGORIA"
                ]
            },
            "campanhaId": {
                "type": "number"
            },
            "quadro": {
                "type": "string",
                "enum": [
                    "MESTRE",
                    "JOGADOR"
                ]
            }
        },
        "required": [
            "recurso",
            "campanhaId",
            "quadro"
        ],
        "additionalProperties": false,
        "description": "Quantos registros ativos de um recurso o quadro tem."
    },
    "QuadroDocumentoOcultarDto": {
        "type": "object",
        "properties": {
            "documentoId": {
                "type": "number"
            }
        },
        "required": [
            "documentoId"
        ],
        "additionalProperties": false,
        "description": "Documento ocultado: os lugares dele saem do quadro dos jogadores."
    },
    "QuadroDocumentoReveladoAnunciarDto": {
        "type": "object",
        "properties": {
            "documentoId": {
                "type": "number"
            }
        },
        "required": [
            "documentoId"
        ],
        "additionalProperties": false,
        "description": "Documento revelado de novo: os lugares dele voltam."
    },
    "QuadroPaginaNovaPrenderDto": {
        "type": "object",
        "properties": {
            "paginaId": {
                "type": "number"
            },
            "usuarioId": {
                "type": "number"
            }
        },
        "required": [
            "paginaId",
            "usuarioId"
        ],
        "additionalProperties": false,
        "description": "Página criada fora do quadro, a prender na zona \"Do Caderno\"."
    },
    "QuadroPaginaNovaGravarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "quadro": {
                "type": "string",
                "enum": [
                    "MESTRE",
                    "JOGADOR"
                ]
            },
            "paginaId": {
                "type": "number"
            },
            "privado": {
                "type": "boolean"
            },
            "usuarioId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId",
            "quadro",
            "paginaId",
            "privado",
            "usuarioId"
        ],
        "additionalProperties": false,
        "description": "A página já lida, pronta para ganhar o lugar."
    },
    "QuadroPaginaNovaGravadaDto": {
        "type": "object",
        "properties": {
            "zonaId": {
                "type": "number"
            },
            "lugarId": {
                "type": "number"
            }
        },
        "required": [
            "zonaId",
            "lugarId"
        ],
        "additionalProperties": false,
        "description": "O que a página nova criou; `null` quando não foi preciso."
    },
    "QuadroPaginaAnunciarDto": {
        "type": "object",
        "properties": {
            "paginaId": {
                "type": "number"
            }
        },
        "required": [
            "paginaId"
        ],
        "additionalProperties": false,
        "description": "Página cujo conteúdo ou visibilidade mudou."
    },
    "QuadroPaginaPrivarDto": {
        "type": "object",
        "properties": {
            "paginaId": {
                "type": "number"
            },
            "autorId": {
                "type": "number"
            }
        },
        "required": [
            "paginaId",
            "autorId"
        ],
        "additionalProperties": false,
        "description": "Página do esquadrão que virou \"Só eu vejo\"."
    },
    "QuadroPaginaCitacoesLimparDto": {
        "type": "object",
        "properties": {
            "paginaId": {
                "type": "number"
            },
            "conteudoMarkdown": {
                "type": "string"
            }
        },
        "required": [
            "paginaId",
            "conteudoMarkdown"
        ],
        "additionalProperties": false,
        "description": "Citações a apagar antes de a página privada passar ao esquadrão."
    },
    "QuadroPaginaCompartilharDto": {
        "type": "object",
        "properties": {
            "paginaId": {
                "type": "number"
            }
        },
        "required": [
            "paginaId"
        ],
        "additionalProperties": false,
        "description": "Página privada que passou ao esquadrão."
    },
    "QuadroPaginaLugaresListarDto": {
        "type": "object",
        "properties": {
            "paginaId": {
                "type": "number"
            }
        },
        "required": [
            "paginaId"
        ],
        "additionalProperties": false,
        "description": "Os lugares de uma página, nos dois quadros."
    },
    "QuadroDocumentoLugaresListarDto": {
        "type": "object",
        "properties": {
            "documentoId": {
                "type": "number"
            }
        },
        "required": [
            "documentoId"
        ],
        "additionalProperties": false,
        "description": "Os lugares de um documento no quadro dos jogadores."
    },
    "QuadroItemPrivadoAvisarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "autorId": {
                "type": "number"
            },
            "lugares": {
                "type": "array",
                "items": {
                    "type": "object",
                    "additionalProperties": true
                }
            },
            "notaIds": {
                "type": "array",
                "items": {
                    "type": "number"
                }
            },
            "paginaIds": {
                "type": "array",
                "items": {
                    "type": "number"
                }
            }
        },
        "required": [
            "campanhaId",
            "autorId",
            "lugares"
        ],
        "additionalProperties": false,
        "description": "Item que virou \"Só eu vejo\": os demais perdem o lugar."
    },
    "QuadroLugaresRecolherDto": {
        "type": "object",
        "properties": {
            "lugares": {
                "type": "array",
                "items": {
                    "type": "object",
                    "additionalProperties": true
                }
            }
        },
        "required": [
            "lugares"
        ],
        "additionalProperties": false,
        "description": "Lugares cujos fios vão junto."
    },
    "QuadroRemovidosDto": {
        "type": "object",
        "properties": {
            "lugares": {
                "type": "array",
                "items": {
                    "type": "object",
                    "additionalProperties": true
                }
            },
            "fios": {
                "type": "array",
                "items": {
                    "type": "object",
                    "additionalProperties": true
                }
            }
        },
        "required": [
            "lugares",
            "fios"
        ],
        "additionalProperties": false,
        "description": "O que sai de um quadro, antes de ser agrupado por quem recebe."
    },
    "QuadroRemocaoPreparadaDto": {
        "type": "object",
        "properties": {
            "tipoItem": {
                "type": "string",
                "enum": [
                    "NOTA",
                    "DOCUMENTO",
                    "PAGINA"
                ]
            },
            "itemId": {
                "type": "number"
            },
            "lugares": {
                "type": "array",
                "items": {
                    "type": "object",
                    "additionalProperties": true
                }
            },
            "fios": {
                "type": "array",
                "items": {
                    "type": "object",
                    "additionalProperties": true
                }
            },
            "pagina": {
                "type": "object",
                "additionalProperties": true
            }
        },
        "required": [
            "tipoItem",
            "itemId",
            "lugares",
            "fios",
            "pagina"
        ],
        "additionalProperties": false,
        "description": "O que foi lido de um item antes de ele ser excluído."
    },
    "QuadroRemovidosEmitirDto": {
        "type": "object",
        "properties": {
            "lugares": {
                "type": "array",
                "items": {
                    "type": "object",
                    "additionalProperties": true
                }
            },
            "fios": {
                "type": "array",
                "items": {
                    "type": "object",
                    "additionalProperties": true
                }
            },
            "recemOcultados": {
                "type": "object",
                "additionalProperties": true
            },
            "acao": {
                "$ref": "#/components/schemas/QuadroAcaoDto"
            }
        },
        "required": [
            "lugares",
            "fios"
        ],
        "additionalProperties": false,
        "description": "Aviso do que saiu; `recemOcultados` são os lugares que acabaram de ser ocultados."
    },
    "QuadroRemovidosGrupoDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "quadro": {
                "type": "string",
                "enum": [
                    "MESTRE",
                    "JOGADOR"
                ]
            },
            "audiencia": {
                "oneOf": [
                    {
                        "type": "object",
                        "additionalProperties": true
                    },
                    {
                        "type": "object",
                        "additionalProperties": true
                    },
                    {
                        "type": "object",
                        "additionalProperties": true
                    },
                    {
                        "type": "object",
                        "additionalProperties": true
                    },
                    {
                        "type": "object",
                        "additionalProperties": true
                    }
                ]
            },
            "lugarIds": {
                "type": "array",
                "items": {
                    "type": "number"
                }
            },
            "fioIds": {
                "type": "array",
                "items": {
                    "type": "number"
                }
            }
        },
        "required": [
            "campanhaId",
            "quadro",
            "audiencia",
            "lugarIds",
            "fioIds"
        ],
        "additionalProperties": false,
        "description": "Um grupo de ids removidos: mesma campanha, quadro e audiência."
    },
    "QuadroRemovidosGrupoRecuperarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "quadro": {
                "type": "string",
                "enum": [
                    "MESTRE",
                    "JOGADOR"
                ]
            },
            "audiencia": {
                "oneOf": [
                    {
                        "type": "object",
                        "additionalProperties": true
                    },
                    {
                        "type": "object",
                        "additionalProperties": true
                    },
                    {
                        "type": "object",
                        "additionalProperties": true
                    },
                    {
                        "type": "object",
                        "additionalProperties": true
                    },
                    {
                        "type": "object",
                        "additionalProperties": true
                    }
                ]
            }
        },
        "required": [
            "campanhaId",
            "quadro",
            "audiencia"
        ],
        "additionalProperties": false,
        "description": "Onde um id removido se agrupa."
    },
    "QuadroLugarEmitirDto": {
        "type": "object",
        "properties": {
            "lugar": {
                "type": "object",
                "additionalProperties": true
            },
            "acao": {
                "$ref": "#/components/schemas/QuadroAcaoDto"
            }
        },
        "required": [
            "lugar"
        ],
        "additionalProperties": false,
        "description": "Aviso de um lugar criado ou alterado."
    },
    "QuadroFioEmitirDto": {
        "type": "object",
        "properties": {
            "fio": {
                "type": "object",
                "additionalProperties": true
            },
            "acao": {
                "$ref": "#/components/schemas/QuadroAcaoDto"
            }
        },
        "required": [
            "fio"
        ],
        "additionalProperties": false,
        "description": "Aviso de um fio criado ou alterado."
    },
    "QuadroLugarFiosEmitirDto": {
        "type": "object",
        "properties": {
            "lugarId": {
                "type": "number"
            }
        },
        "required": [
            "lugarId"
        ],
        "additionalProperties": false,
        "description": "Os fios visíveis de um lugar, a avisar."
    },
    "QuadroNotaEmitirDto": {
        "type": "object",
        "properties": {
            "nota": {
                "type": "object",
                "additionalProperties": true
            },
            "quadro": {
                "type": "string",
                "enum": [
                    "MESTRE",
                    "JOGADOR"
                ]
            },
            "acao": {
                "$ref": "#/components/schemas/QuadroAcaoDto"
            }
        },
        "required": [
            "nota",
            "quadro"
        ],
        "additionalProperties": false,
        "description": "Aviso de uma nota num quadro."
    },
    "QuadroPaginaEmitirDto": {
        "type": "object",
        "properties": {
            "pagina": {
                "type": "object",
                "additionalProperties": true
            }
        },
        "required": [
            "pagina"
        ],
        "additionalProperties": false,
        "description": "Aviso de uma página no quadro onde mora."
    },
    "QuadroZonaEmitirDto": {
        "type": "object",
        "properties": {
            "zona": {
                "type": "object",
                "additionalProperties": true
            },
            "acao": {
                "$ref": "#/components/schemas/QuadroAcaoDto"
            }
        },
        "required": [
            "zona"
        ],
        "additionalProperties": false,
        "description": "Aviso de uma zona criada ou alterada."
    },
    "QuadroCategoriaEmitirDto": {
        "type": "object",
        "properties": {
            "categoria": {
                "type": "object",
                "additionalProperties": true
            }
        },
        "required": [
            "categoria"
        ],
        "additionalProperties": false,
        "description": "Aviso de uma categoria criada ou alterada."
    },
    "QuadroRemocaoEmitirDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "quadro": {
                "type": "string",
                "enum": [
                    "MESTRE",
                    "JOGADOR"
                ]
            },
            "lugarIds": {
                "type": "array",
                "items": {
                    "type": "number"
                }
            },
            "fioIds": {
                "type": "array",
                "items": {
                    "type": "number"
                }
            },
            "zonaIds": {
                "type": "array",
                "items": {
                    "type": "number"
                }
            },
            "categoriaIds": {
                "type": "array",
                "items": {
                    "type": "number"
                }
            },
            "notaIds": {
                "type": "array",
                "items": {
                    "type": "number"
                }
            },
            "paginaIds": {
                "type": "array",
                "items": {
                    "type": "number"
                }
            },
            "audiencia": {
                "oneOf": [
                    {
                        "type": "object",
                        "additionalProperties": true
                    },
                    {
                        "type": "object",
                        "additionalProperties": true
                    },
                    {
                        "type": "object",
                        "additionalProperties": true
                    },
                    {
                        "type": "object",
                        "additionalProperties": true
                    },
                    {
                        "type": "object",
                        "additionalProperties": true
                    }
                ]
            },
            "acao": {
                "$ref": "#/components/schemas/QuadroAcaoDto"
            }
        },
        "required": [
            "campanhaId",
            "quadro"
        ],
        "additionalProperties": false,
        "description": "`quadro:removido`, só com ids. Sem `audiencia`, é a do quadro inteiro."
    },
    "QuadroContextoResolverDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId"
        ],
        "additionalProperties": false,
        "description": "A campanha cujo quadro se pede."
    },
    "QuadroContextoDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "usuarioId": {
                "type": "number"
            },
            "papel": {
                "type": "string",
                "enum": [
                    "MESTRE",
                    "JOGADOR",
                    "ESPECTADOR"
                ]
            },
            "quadroProprio": {
                "type": "string",
                "enum": [
                    "MESTRE",
                    "JOGADOR"
                ]
            },
            "escreve": {
                "type": "boolean"
            }
        },
        "required": [
            "campanhaId",
            "usuarioId",
            "papel",
            "quadroProprio",
            "escreve"
        ],
        "additionalProperties": false,
        "description": "Quem pede, em que quadro escreve e se escreve."
    },
    "QuadroMontarDto": {
        "type": "object",
        "properties": {
            "contexto": {
                "$ref": "#/components/schemas/QuadroContextoDto"
            },
            "quadro": {
                "type": "string",
                "enum": [
                    "MESTRE",
                    "JOGADOR"
                ]
            }
        },
        "required": [
            "contexto",
            "quadro"
        ],
        "additionalProperties": false,
        "description": "O quadro a montar, para quem o lê."
    },
    "QuadroEscritaExigirDto": {
        "type": "object",
        "properties": {
            "contexto": {
                "$ref": "#/components/schemas/QuadroContextoDto"
            },
            "quadro": {
                "type": "string",
                "enum": [
                    "MESTRE",
                    "JOGADOR"
                ]
            }
        },
        "required": [
            "contexto",
            "quadro"
        ],
        "additionalProperties": false,
        "description": "O quadro em que se quer escrever."
    },
    "QuadroRecursoValidarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "quadro": {
                "type": "string",
                "enum": [
                    "MESTRE",
                    "JOGADOR"
                ]
            },
            "nome": {
                "type": "string"
            }
        },
        "required": [
            "campanhaId",
            "quadro",
            "nome"
        ],
        "additionalProperties": false,
        "description": "Uma zona ou categoria que se quer alterar."
    },
    "QuadroLimiteValidarDto": {
        "type": "object",
        "properties": {
            "recurso": {
                "type": "string",
                "enum": [
                    "LUGAR",
                    "FIO",
                    "ZONA",
                    "CATEGORIA"
                ]
            },
            "campanhaId": {
                "type": "number"
            },
            "quadro": {
                "type": "string",
                "enum": [
                    "MESTRE",
                    "JOGADOR"
                ]
            }
        },
        "required": [
            "recurso",
            "campanhaId",
            "quadro"
        ],
        "additionalProperties": false,
        "description": "O recurso que se quer criar num quadro."
    },
    "QuadroIdValidarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "object",
                "additionalProperties": true
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Um id como chegou."
    },
    "QuadroTextoValidarDto": {
        "type": "object",
        "properties": {
            "texto": {
                "type": "object",
                "additionalProperties": true
            },
            "maximo": {
                "type": "number"
            },
            "campo": {
                "type": "string"
            }
        },
        "required": [
            "texto",
            "maximo",
            "campo"
        ],
        "additionalProperties": false,
        "description": "Um texto curto como chegou."
    },
    "QuadroNotaConteudoValidarDto": {
        "type": "object",
        "properties": {
            "conteudoMarkdown": {
                "type": "object",
                "additionalProperties": true
            }
        },
        "required": [
            "conteudoMarkdown"
        ],
        "additionalProperties": false,
        "description": "O texto da nota como chegou."
    },
    "QuadroNotaPrivadoValidarDto": {
        "type": "object",
        "properties": {
            "privado": {
                "type": "object",
                "additionalProperties": true
            },
            "quadro": {
                "type": "string",
                "enum": [
                    "MESTRE",
                    "JOGADOR"
                ]
            }
        },
        "required": [
            "privado",
            "quadro"
        ],
        "additionalProperties": false,
        "description": "O \"Só eu vejo\" como chegou."
    },
    "QuadroPosicaoValidarDto": {
        "type": "object",
        "properties": {
            "posicaoX": {
                "type": "object",
                "additionalProperties": true
            },
            "posicaoY": {
                "type": "object",
                "additionalProperties": true
            }
        },
        "required": [
            "posicaoX",
            "posicaoY"
        ],
        "additionalProperties": false,
        "description": "Uma posição como chegou."
    },
    "QuadroCoordenadaValidarDto": {
        "type": "object",
        "properties": {
            "valor": {
                "type": "object",
                "additionalProperties": true
            }
        },
        "required": [
            "valor"
        ],
        "additionalProperties": false,
        "description": "Um dos eixos de uma posição, como chegou."
    },
    "QuadroPosicaoDto": {
        "type": "object",
        "properties": {
            "posicaoX": {
                "type": "number"
            },
            "posicaoY": {
                "type": "number"
            }
        },
        "required": [
            "posicaoX",
            "posicaoY"
        ],
        "additionalProperties": false,
        "description": "Um ponto do quadro."
    },
    "QuadroRotacaoValidarDto": {
        "type": "object",
        "properties": {
            "rotacao": {
                "type": "object",
                "additionalProperties": true
            }
        },
        "required": [
            "rotacao"
        ],
        "additionalProperties": false,
        "description": "Uma rotação como chegou."
    },
    "QuadroRotuloValidarDto": {
        "type": "object",
        "properties": {
            "rotulo": {
                "type": "object",
                "additionalProperties": true
            }
        },
        "required": [
            "rotulo"
        ],
        "additionalProperties": false,
        "description": "O rótulo de um fio como chegou."
    },
    "QuadroZonaLarguraValidarDto": {
        "type": "object",
        "properties": {
            "largura": {
                "type": "object",
                "additionalProperties": true
            }
        },
        "required": [
            "largura"
        ],
        "additionalProperties": false,
        "description": "A largura de uma zona como chegou."
    },
    "QuadroCorValidarDto": {
        "type": "object",
        "properties": {
            "cor": {
                "type": "object",
                "additionalProperties": true
            }
        },
        "required": [
            "cor"
        ],
        "additionalProperties": false,
        "description": "A cor de uma categoria como chegou."
    },
    "QuadroCategoriaLugarValidarDto": {
        "type": "object",
        "properties": {
            "categoriaId": {
                "type": "number"
            },
            "campanhaId": {
                "type": "number"
            },
            "quadro": {
                "type": "string",
                "enum": [
                    "MESTRE",
                    "JOGADOR"
                ]
            }
        },
        "required": [
            "campanhaId",
            "quadro"
        ],
        "additionalProperties": false,
        "description": "A categoria pedida para um lugar de um quadro."
    },
    "QuadroLinhaLugarValidarDto": {
        "type": "object",
        "properties": {
            "linhaZonaId": {
                "type": "number"
            },
            "lugar": {
                "type": "object",
                "additionalProperties": true
            }
        },
        "required": [
            "lugar"
        ],
        "additionalProperties": false,
        "description": "A linha do tempo pedida para um lugar."
    },
    "QuadroItemValidarDto": {
        "type": "object",
        "properties": {
            "tipoItem": {
                "type": "string",
                "enum": [
                    "NOTA",
                    "DOCUMENTO",
                    "PAGINA"
                ]
            },
            "itemId": {
                "type": "number"
            },
            "contexto": {
                "$ref": "#/components/schemas/QuadroContextoDto"
            }
        },
        "required": [
            "tipoItem",
            "itemId",
            "contexto"
        ],
        "additionalProperties": false,
        "description": "O item que se quer prender no quadro."
    },
    "QuadroAncoraOrigemValidarDto": {
        "type": "object",
        "properties": {
            "ancora": {
                "oneOf": [
                    {
                        "$ref": "#/components/schemas/QuadroAncoraTrechoDto"
                    },
                    {
                        "$ref": "#/components/schemas/QuadroAncoraPontoDto"
                    }
                ]
            },
            "origem": {
                "type": "object",
                "additionalProperties": true
            }
        },
        "required": [
            "origem"
        ],
        "additionalProperties": false,
        "description": "De onde o fio quer sair."
    },
    "QuadroPontoValidarDto": {
        "type": "object",
        "properties": {
            "ancora": {
                "$ref": "#/components/schemas/QuadroAncoraPontoDto"
            }
        },
        "required": [
            "ancora"
        ],
        "additionalProperties": false,
        "description": "Um ponto numa foto, como chegou."
    },
    "QuadroPontoNovoValidarDto": {
        "type": "object",
        "properties": {
            "ancora": {
                "$ref": "#/components/schemas/QuadroAncoraPontoDto"
            },
            "fio": {
                "type": "object",
                "additionalProperties": true
            }
        },
        "required": [
            "ancora",
            "fio"
        ],
        "additionalProperties": false,
        "description": "O ponto remarcado de um fio que já existe."
    },
    "QuadroLugarVisivelRecuperarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Um lugar que quem pede precisa poder ver."
    },
    "QuadroLugarEdicaoRecuperarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Um lugar que quem pede precisa poder alterar."
    },
    "QuadroLugarComContextoDto": {
        "type": "object",
        "properties": {
            "lugar": {
                "type": "object",
                "additionalProperties": true
            },
            "contexto": {
                "$ref": "#/components/schemas/QuadroContextoDto"
            }
        },
        "required": [
            "lugar",
            "contexto"
        ],
        "additionalProperties": false,
        "description": "O lugar e quem o pediu."
    },
    "QuadroPontaRecuperarDto": {
        "type": "object",
        "properties": {
            "lugarId": {
                "type": "number"
            },
            "contexto": {
                "$ref": "#/components/schemas/QuadroContextoDto"
            }
        },
        "required": [
            "lugarId",
            "contexto"
        ],
        "additionalProperties": false,
        "description": "Uma ponta de fio na campanha de quem pede."
    },
    "QuadroFioEdicaoRecuperarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Um fio que quem pede precisa poder alterar."
    },
    "QuadroNotaEdicaoRecuperarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Uma nota que quem pede precisa poder alterar."
    },
    "QuadroNotaComContextoDto": {
        "type": "object",
        "properties": {
            "nota": {
                "type": "object",
                "additionalProperties": true
            },
            "contexto": {
                "$ref": "#/components/schemas/QuadroContextoDto"
            }
        },
        "required": [
            "nota",
            "contexto"
        ],
        "additionalProperties": false,
        "description": "A nota e quem a pediu."
    },
    "QuadroZonaEdicaoRecuperarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Uma zona que quem pede precisa poder alterar."
    },
    "QuadroCategoriaEdicaoRecuperarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Uma categoria que quem pede precisa poder alterar."
    },
    "QuadroLugarResponderDto": {
        "type": "object",
        "properties": {
            "contexto": {
                "$ref": "#/components/schemas/QuadroContextoDto"
            },
            "lugar": {
                "type": "object",
                "additionalProperties": true
            }
        },
        "required": [
            "contexto",
            "lugar"
        ],
        "additionalProperties": false,
        "description": "O lugar que vai como resposta a quem pediu."
    },
    "QuadroNotaPropagarDto": {
        "type": "object",
        "properties": {
            "anterior": {
                "type": "object",
                "additionalProperties": true
            },
            "atual": {
                "type": "object",
                "additionalProperties": true
            },
            "acao": {
                "$ref": "#/components/schemas/QuadroAcaoDto"
            }
        },
        "required": [
            "anterior",
            "atual",
            "acao"
        ],
        "additionalProperties": false,
        "description": "A nota antes e depois de alterada."
    },
    "QuadroNotaGravarDto": {
        "type": "object",
        "properties": {
            "nota": {
                "type": "object",
                "additionalProperties": true
            },
            "posicao": {
                "$ref": "#/components/schemas/QuadroPosicaoDto"
            },
            "rotacao": {
                "type": "number"
            },
            "categoriaId": {
                "type": "number"
            }
        },
        "required": [
            "nota",
            "posicao",
            "rotacao",
            "categoriaId"
        ],
        "additionalProperties": false,
        "description": "A nota nova e o lugar em que ela nasce."
    },
    "QuadroQuandoGravarDto": {
        "type": "object",
        "properties": {
            "quando": {
                "type": "object",
                "additionalProperties": true
            },
            "posicao": {
                "$ref": "#/components/schemas/QuadroPosicaoDto"
            }
        },
        "required": [
            "quando",
            "posicao"
        ],
        "additionalProperties": false,
        "description": "O \"Quando\" e, se o lugar também mudou, a posição."
    },
    "QuadroPartesDataDto": {
        "type": "object",
        "properties": {
            "quandoAno": {
                "type": "number"
            },
            "quandoMes": {
                "type": "number"
            },
            "quandoDia": {
                "type": "number"
            }
        },
        "required": [
            "quandoAno",
            "quandoMes",
            "quandoDia"
        ],
        "additionalProperties": false,
        "description": "A data do \"Quando\" nas colunas do lugar."
    },
    "QuadroLugarReveladoGravarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "documentoId": {
                "type": "number"
            },
            "tipoDocumento": {
                "type": "string",
                "enum": [
                    "TEXTO",
                    "IMAGEM"
                ]
            },
            "usuarioId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId",
            "documentoId",
            "tipoDocumento",
            "usuarioId"
        ],
        "additionalProperties": false,
        "description": "O documento revelado que vai para o quadro dos jogadores."
    },
    "QuadroLugarReveladoGravadoDto": {
        "type": "object",
        "properties": {
            "existenteId": {
                "type": "number"
            },
            "zonaId": {
                "type": "number"
            },
            "lugarId": {
                "type": "number"
            }
        },
        "required": [
            "existenteId",
            "zonaId",
            "lugarId"
        ],
        "additionalProperties": false,
        "description": "O que já havia ou o que foi criado ao revelar no quadro."
    },
    "QuadroPosicaoMestreEscolherDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId"
        ],
        "additionalProperties": false,
        "description": "Onde cai o que o mestre revela."
    },
    "QuadroPosicaoMestreDto": {
        "type": "object",
        "properties": {
            "posicao": {
                "$ref": "#/components/schemas/QuadroPosicaoDto"
            },
            "zonaId": {
                "type": "number"
            }
        },
        "required": [
            "posicao",
            "zonaId"
        ],
        "additionalProperties": false,
        "description": "A posição escolhida e a zona criada para ela, se houve."
    },
    "QuadroAncoraTrechoDto": {
        "type": "object",
        "properties": {
            "tipo": {
                "type": "string"
            },
            "citacao": {
                "type": "string",
                "description": "Texto do bloco, sem formatação. Vazio quando foi apagado ao compartilhar a página."
            },
            "indiceBloco": {
                "type": "number",
                "description": "Índice do bloco na hora de ligar."
            }
        },
        "required": [
            "tipo",
            "citacao",
            "indiceBloco"
        ],
        "additionalProperties": false,
        "description": "Ponta de fio num trecho de página. Como achá-lo: `validators/quadro.trecho.ts`."
    },
    "QuadroAncoraPontoDto": {
        "type": "object",
        "properties": {
            "tipo": {
                "type": "string"
            },
            "x": {
                "type": "number"
            },
            "y": {
                "type": "number"
            },
            "rotulo": {
                "type": "string"
            }
        },
        "required": [
            "tipo",
            "x",
            "y",
            "rotulo"
        ],
        "additionalProperties": false,
        "description": "Ponta de fio num ponto da foto, de 0 a 1 sobre a imagem (`validators/quadro.ponto.ts`)."
    },
    "QuadroNotaDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "quadroOrigem": {
                "type": "string",
                "enum": [
                    "MESTRE",
                    "JOGADOR"
                ]
            },
            "titulo": {
                "type": "string"
            },
            "conteudoMarkdown": {
                "type": "string"
            },
            "usuarioAutorId": {
                "type": "number"
            },
            "autorNome": {
                "type": "string"
            },
            "privado": {
                "type": "boolean"
            },
            "createdDate": {
                "type": "string"
            },
            "updatedDate": {
                "type": "string"
            }
        },
        "required": [
            "id",
            "quadroOrigem",
            "titulo",
            "conteudoMarkdown",
            "usuarioAutorId",
            "autorNome",
            "privado",
            "createdDate",
            "updatedDate"
        ],
        "additionalProperties": false,
        "description": "Conteúdo de uma nota. `quadroOrigem` é o quadro em que ela nasceu e decide quem a altera."
    },
    "QuadroDocumentoDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "titulo": {
                "type": "string"
            },
            "tipo": {
                "type": "string",
                "enum": [
                    "TEXTO",
                    "IMAGEM"
                ]
            },
            "trecho": {
                "type": "string",
                "description": "Começo do texto de um documento `TEXTO`; `null` na imagem."
            },
            "imagemUrl": {
                "type": "string"
            },
            "revelado": {
                "type": "boolean"
            }
        },
        "required": [
            "id",
            "titulo",
            "tipo",
            "trecho",
            "imagemUrl",
            "revelado"
        ],
        "additionalProperties": false,
        "description": "Resumo de um documento da Biblioteca no papel. O conteúdo é editado só na Biblioteca."
    },
    "QuadroPaginaDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "tipo": {
                "type": "string",
                "enum": [
                    "PRIVADA",
                    "ESQUADRAO"
                ]
            },
            "titulo": {
                "type": "string"
            },
            "conteudoMarkdown": {
                "type": "string"
            },
            "usuarioAutorId": {
                "type": "number"
            },
            "autorNome": {
                "type": "string"
            },
            "privado": {
                "type": "boolean"
            },
            "createdDate": {
                "type": "string"
            },
            "updatedDate": {
                "type": "string"
            }
        },
        "required": [
            "id",
            "tipo",
            "titulo",
            "conteudoMarkdown",
            "usuarioAutorId",
            "autorNome",
            "privado",
            "createdDate",
            "updatedDate"
        ],
        "additionalProperties": false,
        "description": "Página do Caderno presa no quadro. `usuarioAutorId` é `null` na página do esquadrão."
    },
    "QuadroQuandoDto": {
        "type": "object",
        "properties": {
            "data": {
                "type": "string"
            },
            "hora": {
                "type": "string"
            }
        },
        "required": [
            "data",
            "hora"
        ],
        "additionalProperties": false,
        "description": "\"Quando\" aconteceu, no mundo do jogo. A data é `AAAA-MM-DD` ou, sem ano, `--MM-DD`; a hora é\n`HH:MM`. Pelo menos uma das duas existe."
    },
    "QuadroLugarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "tipoItem": {
                "type": "string",
                "enum": [
                    "NOTA",
                    "DOCUMENTO",
                    "PAGINA"
                ]
            },
            "posicaoX": {
                "type": "number"
            },
            "posicaoY": {
                "type": "number"
            },
            "largura": {
                "type": "number"
            },
            "rotacao": {
                "type": "number"
            },
            "categoriaId": {
                "type": "number"
            },
            "dosJogadores": {
                "type": "boolean",
                "description": "Item que nasceu entre os jogadores: no quadro do mestre, é só leitura."
            },
            "createdDate": {
                "type": "string"
            },
            "presoPorNome": {
                "type": "string",
                "description": "Quem prendeu o item neste quadro; `null` no lugar criado antes de isso ser registrado."
            },
            "presoPeloMestre": {
                "type": "boolean",
                "description": "Documento que o mestre revelou direto no quadro dos jogadores (`quadro-08`)."
            },
            "quando": {
                "$ref": "#/components/schemas/QuadroQuandoDto",
                "description": "A leitura deste quadro sobre o momento do item (`quadro-09`)."
            },
            "linhaZonaId": {
                "type": "number",
                "description": "A zona de linha do tempo em que o item está; `null` fora de uma linha."
            },
            "nota": {
                "$ref": "#/components/schemas/QuadroNotaDto"
            },
            "documento": {
                "$ref": "#/components/schemas/QuadroDocumentoDto"
            },
            "pagina": {
                "$ref": "#/components/schemas/QuadroPaginaDto"
            }
        },
        "required": [
            "id",
            "tipoItem",
            "posicaoX",
            "posicaoY",
            "largura",
            "rotacao",
            "categoriaId",
            "dosJogadores",
            "createdDate",
            "presoPorNome",
            "presoPeloMestre",
            "quando",
            "linhaZonaId",
            "nota",
            "documento",
            "pagina"
        ],
        "additionalProperties": false,
        "description": "A presença de um item num quadro. Só o campo do `tipoItem` vem preenchido."
    },
    "QuadroFioDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "lugarOrigemId": {
                "type": "number"
            },
            "lugarDestinoId": {
                "type": "number"
            },
            "rotulo": {
                "type": "string"
            },
            "duvida": {
                "type": "boolean"
            },
            "ancoraOrigem": {
                "oneOf": [
                    {
                        "$ref": "#/components/schemas/QuadroAncoraTrechoDto"
                    },
                    {
                        "$ref": "#/components/schemas/QuadroAncoraPontoDto"
                    }
                ]
            },
            "ancoraDestino": {
                "oneOf": [
                    {
                        "$ref": "#/components/schemas/QuadroAncoraTrechoDto"
                    },
                    {
                        "$ref": "#/components/schemas/QuadroAncoraPontoDto"
                    }
                ]
            }
        },
        "required": [
            "id",
            "lugarOrigemId",
            "lugarDestinoId",
            "rotulo",
            "duvida",
            "ancoraOrigem",
            "ancoraDestino"
        ],
        "additionalProperties": false,
        "description": "Fio entre dois lugares do mesmo quadro."
    },
    "QuadroZonaDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "tipo": {
                "type": "string",
                "enum": [
                    "REGIAO",
                    "LINHA_DO_TEMPO"
                ]
            },
            "nome": {
                "type": "string"
            },
            "posicaoX": {
                "type": "number"
            },
            "posicaoY": {
                "type": "number"
            },
            "largura": {
                "type": "number"
            }
        },
        "required": [
            "id",
            "tipo",
            "nome",
            "posicaoX",
            "posicaoY",
            "largura"
        ],
        "additionalProperties": false,
        "description": "Etiqueta que nomeia uma região do quadro."
    },
    "QuadroCategoriaDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "nome": {
                "type": "string"
            },
            "cor": {
                "type": "string",
                "enum": [
                    "AMARELO",
                    "ROSA",
                    "PESSEGO",
                    "LILAS",
                    "VERDE",
                    "AZUL",
                    "AREIA",
                    "MAGENTA"
                ]
            },
            "ordem": {
                "type": "number"
            }
        },
        "required": [
            "id",
            "nome",
            "cor",
            "ordem"
        ],
        "additionalProperties": false,
        "description": "Categoria de um quadro: nome e cor de papel."
    },
    "QuadroItemDto": {
        "type": "object",
        "properties": {
            "tipoItem": {
                "type": "string",
                "enum": [
                    "NOTA",
                    "DOCUMENTO",
                    "PAGINA"
                ]
            },
            "itemId": {
                "type": "number"
            }
        },
        "required": [
            "tipoItem",
            "itemId"
        ],
        "additionalProperties": false,
        "description": "Item já presente no quadro do mestre — só o mestre recebe."
    },
    "QuadroRecuperarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId"
        ],
        "additionalProperties": false,
        "description": "Entrada da leitura de um quadro — o `campanhaId` vem da rota."
    },
    "QuadroJogadoresPreviaRecuperarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "usuarioAlvoId": {
                "type": "number",
                "description": "O jogador cujo recorte o mestre quer ver."
            }
        },
        "required": [
            "campanhaId",
            "usuarioAlvoId"
        ],
        "additionalProperties": false,
        "description": "Entrada da prévia do quadro dos jogadores — `campanhaId` e `usuarioAlvoId` vêm da rota."
    },
    "QuadroDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "tipo": {
                "type": "string",
                "enum": [
                    "MESTRE",
                    "JOGADOR"
                ]
            },
            "editavel": {
                "type": "boolean",
                "description": "`false` para o mestre no quadro dos jogadores e para o espectador."
            },
            "lugares": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/QuadroLugarDto"
                }
            },
            "fios": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/QuadroFioDto"
                }
            },
            "zonas": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/QuadroZonaDto"
                }
            },
            "categorias": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/QuadroCategoriaDto"
                }
            },
            "notasSoltas": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/QuadroNotaDto"
                },
                "description": "Notas nascidas neste quadro que não estão presas nele — recuperáveis."
            },
            "paginasSoltas": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/QuadroPaginaDto"
                },
                "description": "Páginas deste quadro que não estão presas nele — continuam no Caderno."
            },
            "itensNoQuadroMestre": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/QuadroItemDto"
                },
                "description": "Para o mestre lendo o quadro dos jogadores; vazio para os demais."
            }
        },
        "required": [
            "campanhaId",
            "tipo",
            "editavel",
            "lugares",
            "fios",
            "zonas",
            "categorias",
            "notasSoltas",
            "paginasSoltas",
            "itensNoQuadroMestre"
        ],
        "additionalProperties": false,
        "description": "O quadro inteiro, já recortado para quem pede."
    },
    "QuadroNotaCriarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "titulo": {
                "type": "string"
            },
            "conteudoMarkdown": {
                "type": "string"
            },
            "privado": {
                "type": "boolean",
                "description": "\"Só eu vejo\" — só no quadro dos jogadores."
            },
            "posicaoX": {
                "type": "number"
            },
            "posicaoY": {
                "type": "number"
            },
            "rotacao": {
                "type": "number"
            },
            "categoriaId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId",
            "titulo",
            "conteudoMarkdown",
            "privado",
            "posicaoX",
            "posicaoY"
        ],
        "additionalProperties": false,
        "description": "Entrada da criação de nota: ela nasce presa no quadro de quem cria."
    },
    "QuadroNotaCriadaDto": {
        "type": "object",
        "properties": {
            "lugar": {
                "$ref": "#/components/schemas/QuadroLugarDto"
            }
        },
        "required": [
            "lugar"
        ],
        "additionalProperties": false,
        "description": "Saída da criação de nota — o lugar em que ela nasceu."
    },
    "QuadroNotaAlterarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "titulo": {
                "type": "string"
            },
            "conteudoMarkdown": {
                "type": "string"
            },
            "privado": {
                "type": "boolean"
            }
        },
        "required": [
            "id",
            "titulo",
            "conteudoMarkdown",
            "privado"
        ],
        "additionalProperties": false,
        "description": "Entrada da alteração do conteúdo de uma nota. Vence a última gravação."
    },
    "QuadroNotaAlteradaDto": {
        "type": "object",
        "properties": {
            "nota": {
                "$ref": "#/components/schemas/QuadroNotaDto"
            }
        },
        "required": [
            "nota"
        ],
        "additionalProperties": false,
        "description": "Saída da alteração de nota."
    },
    "QuadroNotaExcluirDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Entrada da exclusão lógica de uma nota, com os lugares e fios dela."
    },
    "QuadroPaginaCriarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "titulo": {
                "type": "string"
            },
            "posicaoX": {
                "type": "number"
            },
            "posicaoY": {
                "type": "number"
            },
            "categoriaId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId",
            "titulo",
            "posicaoX",
            "posicaoY"
        ],
        "additionalProperties": false,
        "description": "Entrada de \"+ Página\": ela nasce presa no ponto informado. No quadro dos jogadores é compartilhada\n(do esquadrão); no do mestre, privada dele."
    },
    "QuadroPaginaCriadaDto": {
        "type": "object",
        "properties": {
            "lugar": {
                "$ref": "#/components/schemas/QuadroLugarDto"
            }
        },
        "required": [
            "lugar"
        ],
        "additionalProperties": false,
        "description": "Saída de \"+ Página\" — o lugar em que ela nasceu."
    },
    "QuadroLugarCriarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "tipoItem": {
                "type": "string",
                "enum": [
                    "NOTA",
                    "DOCUMENTO",
                    "PAGINA"
                ]
            },
            "itemId": {
                "type": "number"
            },
            "posicaoX": {
                "type": "number"
            },
            "posicaoY": {
                "type": "number"
            },
            "rotacao": {
                "type": "number"
            },
            "categoriaId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId",
            "tipoItem",
            "itemId",
            "posicaoX",
            "posicaoY"
        ],
        "additionalProperties": false,
        "description": "Entrada de \"prender no quadro\" um item que já existe. Idempotente."
    },
    "QuadroLugarCriadoDto": {
        "type": "object",
        "properties": {
            "lugar": {
                "$ref": "#/components/schemas/QuadroLugarDto"
            }
        },
        "required": [
            "lugar"
        ],
        "additionalProperties": false,
        "description": "Saída de \"prender no quadro\" — o lugar, novo ou já existente."
    },
    "QuadroDocumentoRevelarDto": {
        "type": "object",
        "properties": {
            "documentoId": {
                "type": "number"
            }
        },
        "required": [
            "documentoId"
        ],
        "additionalProperties": false,
        "description": "Entrada de \"Revelar no quadro\" (`quadro-08`), só do mestre: revela o documento, se preciso, e o\nprende no quadro dos jogadores. Idempotente."
    },
    "QuadroDocumentoReveladoDto": {
        "type": "object",
        "properties": {
            "lugar": {
                "$ref": "#/components/schemas/QuadroLugarDto"
            }
        },
        "required": [
            "lugar"
        ],
        "additionalProperties": false,
        "description": "Saída de \"Revelar no quadro\" — o lugar no quadro dos jogadores, novo ou já existente."
    },
    "QuadroLugarPosicaoAlterarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "posicaoX": {
                "type": "number"
            },
            "posicaoY": {
                "type": "number"
            }
        },
        "required": [
            "id",
            "posicaoX",
            "posicaoY"
        ],
        "additionalProperties": false,
        "description": "Entrada de \"mover\" — grava uma vez, ao soltar."
    },
    "QuadroLugarPosicaoAlteradaDto": {
        "type": "object",
        "properties": {
            "lugar": {
                "$ref": "#/components/schemas/QuadroLugarDto"
            }
        },
        "required": [
            "lugar"
        ],
        "additionalProperties": false,
        "description": "Saída de \"mover\"."
    },
    "QuadroLugarQuandoAlterarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "quando": {
                "$ref": "#/components/schemas/QuadroQuandoDto"
            },
            "linhaZonaId": {
                "type": "number"
            },
            "posicaoX": {
                "type": "number"
            },
            "posicaoY": {
                "type": "number"
            }
        },
        "required": [
            "id",
            "quando",
            "linhaZonaId"
        ],
        "additionalProperties": false,
        "description": "Entrada de \"Quando\" e da linha do tempo: grava a hora do lugar e se ele está numa faixa. Estar\nnuma linha exige um \"Quando\"; sair dela o mantém. A posição vem quando o item é solto fora."
    },
    "QuadroLugarQuandoAlteradoDto": {
        "type": "object",
        "properties": {
            "lugar": {
                "$ref": "#/components/schemas/QuadroLugarDto"
            }
        },
        "required": [
            "lugar"
        ],
        "additionalProperties": false,
        "description": "Saída de \"Quando\"."
    },
    "QuadroLugarCategoriaAlterarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "categoriaId": {
                "type": "number"
            }
        },
        "required": [
            "id",
            "categoriaId"
        ],
        "additionalProperties": false,
        "description": "Entrada da categorização de um lugar; `null` tira a categoria."
    },
    "QuadroLugarCategoriaAlteradaDto": {
        "type": "object",
        "properties": {
            "lugar": {
                "$ref": "#/components/schemas/QuadroLugarDto"
            }
        },
        "required": [
            "lugar"
        ],
        "additionalProperties": false,
        "description": "Saída da categorização."
    },
    "QuadroLugarRemoverDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Entrada de \"tirar do quadro\": apaga o lugar e os fios dele, nunca o item."
    },
    "QuadroLugarMestreCriarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "posicaoX": {
                "type": "number"
            },
            "posicaoY": {
                "type": "number"
            }
        },
        "required": [
            "id",
            "posicaoX",
            "posicaoY"
        ],
        "additionalProperties": false,
        "description": "Entrada de \"levar para o meu quadro\" — o `id` é o lugar no quadro dos jogadores."
    },
    "QuadroLugarMestreCriadoDto": {
        "type": "object",
        "properties": {
            "lugar": {
                "$ref": "#/components/schemas/QuadroLugarDto"
            }
        },
        "required": [
            "lugar"
        ],
        "additionalProperties": false,
        "description": "Saída de \"levar para o meu quadro\" — o lugar no quadro do mestre, novo ou já existente."
    },
    "QuadroFioCriarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "lugarOrigemId": {
                "type": "number"
            },
            "lugarDestinoId": {
                "type": "number"
            },
            "rotulo": {
                "type": "string"
            },
            "duvida": {
                "type": "boolean"
            },
            "ancoraOrigem": {
                "oneOf": [
                    {
                        "$ref": "#/components/schemas/QuadroAncoraTrechoDto"
                    },
                    {
                        "$ref": "#/components/schemas/QuadroAncoraPontoDto"
                    }
                ],
                "description": "De onde o fio sai: um trecho, se a origem é uma página; um ponto, se é uma foto."
            }
        },
        "required": [
            "campanhaId",
            "lugarOrigemId",
            "lugarDestinoId"
        ],
        "additionalProperties": false,
        "description": "Entrada da criação de fio."
    },
    "QuadroFioCriadoDto": {
        "type": "object",
        "properties": {
            "fio": {
                "$ref": "#/components/schemas/QuadroFioDto"
            }
        },
        "required": [
            "fio"
        ],
        "additionalProperties": false,
        "description": "Saída da criação de fio."
    },
    "QuadroFioAlterarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "rotulo": {
                "type": "string"
            },
            "duvida": {
                "type": "boolean"
            },
            "ancoraOrigem": {
                "$ref": "#/components/schemas/QuadroAncoraPontoDto",
                "description": "Ponto novo de um fio que já sai de um ponto; ausente, o atual fica."
            }
        },
        "required": [
            "id",
            "rotulo",
            "duvida"
        ],
        "additionalProperties": false,
        "description": "Entrada da alteração do rótulo, da marca \"em dúvida\" e do ponto na foto."
    },
    "QuadroFioAlteradoDto": {
        "type": "object",
        "properties": {
            "fio": {
                "$ref": "#/components/schemas/QuadroFioDto"
            }
        },
        "required": [
            "fio"
        ],
        "additionalProperties": false,
        "description": "Saída da alteração de fio."
    },
    "QuadroFioExcluirDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Entrada de \"cortar o fio\"."
    },
    "QuadroZonaCriarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "tipo": {
                "type": "string",
                "enum": [
                    "REGIAO",
                    "LINHA_DO_TEMPO"
                ]
            },
            "nome": {
                "type": "string"
            },
            "posicaoX": {
                "type": "number"
            },
            "posicaoY": {
                "type": "number"
            },
            "largura": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId",
            "tipo",
            "nome",
            "posicaoX",
            "posicaoY"
        ],
        "additionalProperties": false,
        "description": "Entrada da criação de zona."
    },
    "QuadroZonaCriadaDto": {
        "type": "object",
        "properties": {
            "zona": {
                "$ref": "#/components/schemas/QuadroZonaDto"
            }
        },
        "required": [
            "zona"
        ],
        "additionalProperties": false,
        "description": "Saída da criação de zona."
    },
    "QuadroZonaAlterarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "nome": {
                "type": "string"
            },
            "posicaoX": {
                "type": "number"
            },
            "posicaoY": {
                "type": "number"
            },
            "largura": {
                "type": "number"
            }
        },
        "required": [
            "id",
            "nome",
            "posicaoX",
            "posicaoY"
        ],
        "additionalProperties": false,
        "description": "Entrada da alteração de zona: renomear, arrastar ou redimensionar."
    },
    "QuadroZonaAlteradaDto": {
        "type": "object",
        "properties": {
            "zona": {
                "$ref": "#/components/schemas/QuadroZonaDto"
            }
        },
        "required": [
            "zona"
        ],
        "additionalProperties": false,
        "description": "Saída da alteração de zona."
    },
    "QuadroZonaExcluirDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Entrada da exclusão de zona."
    },
    "QuadroCategoriaCriarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "nome": {
                "type": "string"
            },
            "cor": {
                "type": "string",
                "enum": [
                    "AMARELO",
                    "ROSA",
                    "PESSEGO",
                    "LILAS",
                    "VERDE",
                    "AZUL",
                    "AREIA",
                    "MAGENTA"
                ]
            }
        },
        "required": [
            "campanhaId",
            "nome",
            "cor"
        ],
        "additionalProperties": false,
        "description": "Entrada da criação de categoria."
    },
    "QuadroCategoriaCriadaDto": {
        "type": "object",
        "properties": {
            "categoria": {
                "$ref": "#/components/schemas/QuadroCategoriaDto"
            }
        },
        "required": [
            "categoria"
        ],
        "additionalProperties": false,
        "description": "Saída da criação de categoria."
    },
    "QuadroCategoriaAlterarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "nome": {
                "type": "string"
            },
            "cor": {
                "type": "string",
                "enum": [
                    "AMARELO",
                    "ROSA",
                    "PESSEGO",
                    "LILAS",
                    "VERDE",
                    "AZUL",
                    "AREIA",
                    "MAGENTA"
                ]
            }
        },
        "required": [
            "id",
            "nome",
            "cor"
        ],
        "additionalProperties": false,
        "description": "Entrada da alteração de categoria."
    },
    "QuadroCategoriaAlteradaDto": {
        "type": "object",
        "properties": {
            "categoria": {
                "$ref": "#/components/schemas/QuadroCategoriaDto"
            }
        },
        "required": [
            "categoria"
        ],
        "additionalProperties": false,
        "description": "Saída da alteração de categoria."
    },
    "QuadroCategoriaExcluirDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Entrada da exclusão de categoria; os lugares dela ficam sem categoria."
    },
    "QuadroLugarEventoDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "quadro": {
                "type": "string",
                "enum": [
                    "MESTRE",
                    "JOGADOR"
                ]
            },
            "lugar": {
                "$ref": "#/components/schemas/QuadroLugarDto"
            },
            "acao": {
                "$ref": "#/components/schemas/QuadroAcaoDto",
                "description": "Quem fez, quando o evento vem de uma ação de alguém no quadro."
            }
        },
        "required": [
            "campanhaId",
            "quadro",
            "lugar"
        ],
        "additionalProperties": false,
        "description": "Evento `quadro:lugar-alterado` — lugar novo, movido, categorizado ou de volta à vista."
    },
    "QuadroItemEventoDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "quadro": {
                "type": "string",
                "enum": [
                    "MESTRE",
                    "JOGADOR"
                ]
            },
            "nota": {
                "$ref": "#/components/schemas/QuadroNotaDto"
            },
            "pagina": {
                "$ref": "#/components/schemas/QuadroPaginaDto"
            },
            "acao": {
                "$ref": "#/components/schemas/QuadroAcaoDto",
                "description": "Quem fez, quando o evento vem de uma ação de alguém no quadro."
            }
        },
        "required": [
            "campanhaId",
            "quadro",
            "nota",
            "pagina"
        ],
        "additionalProperties": false,
        "description": "Evento `quadro:item-alterado` — o conteúdo mudou; vale para o lugar e para os itens soltos. Só um\nentre `nota` e `pagina` vem preenchido."
    },
    "QuadroFioEventoDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "quadro": {
                "type": "string",
                "enum": [
                    "MESTRE",
                    "JOGADOR"
                ]
            },
            "fio": {
                "$ref": "#/components/schemas/QuadroFioDto"
            },
            "acao": {
                "$ref": "#/components/schemas/QuadroAcaoDto",
                "description": "Quem fez, quando o evento vem de uma ação de alguém no quadro."
            }
        },
        "required": [
            "campanhaId",
            "quadro",
            "fio"
        ],
        "additionalProperties": false,
        "description": "Evento `quadro:fio-alterado`."
    },
    "QuadroZonaEventoDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "quadro": {
                "type": "string",
                "enum": [
                    "MESTRE",
                    "JOGADOR"
                ]
            },
            "zona": {
                "$ref": "#/components/schemas/QuadroZonaDto"
            },
            "acao": {
                "$ref": "#/components/schemas/QuadroAcaoDto",
                "description": "Quem fez, quando o evento vem de uma ação de alguém no quadro."
            }
        },
        "required": [
            "campanhaId",
            "quadro",
            "zona"
        ],
        "additionalProperties": false,
        "description": "Evento `quadro:zona-alterada`."
    },
    "QuadroCategoriaEventoDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "quadro": {
                "type": "string",
                "enum": [
                    "MESTRE",
                    "JOGADOR"
                ]
            },
            "categoria": {
                "$ref": "#/components/schemas/QuadroCategoriaDto"
            }
        },
        "required": [
            "campanhaId",
            "quadro",
            "categoria"
        ],
        "additionalProperties": false,
        "description": "Evento `quadro:categoria-alterada`."
    },
    "QuadroRemocaoEventoDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "quadro": {
                "type": "string",
                "enum": [
                    "MESTRE",
                    "JOGADOR"
                ]
            },
            "lugarIds": {
                "type": "array",
                "items": {
                    "type": "number"
                }
            },
            "fioIds": {
                "type": "array",
                "items": {
                    "type": "number"
                }
            },
            "zonaIds": {
                "type": "array",
                "items": {
                    "type": "number"
                }
            },
            "categoriaIds": {
                "type": "array",
                "items": {
                    "type": "number"
                }
            },
            "notaIds": {
                "type": "array",
                "items": {
                    "type": "number"
                },
                "description": "Notas que deixaram de existir (ou de ser visíveis a quem recebe)."
            },
            "paginaIds": {
                "type": "array",
                "items": {
                    "type": "number"
                },
                "description": "Páginas que deixaram de existir (ou de ser visíveis a quem recebe)."
            },
            "acao": {
                "$ref": "#/components/schemas/QuadroAcaoDto",
                "description": "Quem fez, quando o evento vem de uma ação de alguém no quadro."
            }
        },
        "required": [
            "campanhaId",
            "quadro",
            "lugarIds",
            "fioIds",
            "zonaIds",
            "categoriaIds",
            "notaIds",
            "paginaIds"
        ],
        "additionalProperties": false,
        "description": "Evento `quadro:removido` — só ids, nunca título nem conteúdo."
    },
    "QuadroAcaoDto": {
        "type": "object",
        "properties": {
            "usuarioId": {
                "type": "number"
            },
            "tipo": {
                "type": "string",
                "enum": [
                    "CRIOU",
                    "PRENDEU",
                    "ALTEROU",
                    "MOVEU",
                    "TIROU",
                    "LIGOU",
                    "CORTOU",
                    "DATOU"
                ]
            }
        },
        "required": [
            "usuarioId",
            "tipo"
        ],
        "additionalProperties": false,
        "description": "Quem fez o quê, junto do evento de gravação."
    },
    "QuadroPresencaPontoDto": {
        "type": "object",
        "properties": {
            "x": {
                "type": "number"
            },
            "y": {
                "type": "number"
            }
        },
        "required": [
            "x",
            "y"
        ],
        "additionalProperties": false,
        "description": "Posição em coordenadas do quadro."
    },
    "QuadroPresencaSeguraDto": {
        "type": "object",
        "properties": {
            "tipo": {
                "type": "string",
                "enum": [
                    "lugar",
                    "zona"
                ]
            },
            "id": {
                "type": "number"
            },
            "x": {
                "type": "number"
            },
            "y": {
                "type": "number"
            }
        },
        "required": [
            "tipo",
            "id",
            "x",
            "y"
        ],
        "additionalProperties": false,
        "description": "O que a mão segura e onde ele está durante o arrasto."
    },
    "QuadroPresencaFioDto": {
        "type": "object",
        "properties": {
            "origemId": {
                "type": "number"
            },
            "bloco": {
                "type": "number"
            }
        },
        "required": [
            "origemId",
            "bloco"
        ],
        "additionalProperties": false,
        "description": "Fio sendo puxado: de que lugar e, numa página, de que bloco. A ponta é a mão."
    },
    "QuadroPresencaDto": {
        "type": "object",
        "properties": {
            "quadro": {
                "type": "string",
                "enum": [
                    "MESTRE",
                    "JOGADOR"
                ]
            },
            "cor": {
                "type": "string",
                "description": "Cor da pessoa, a mesma da presença do Caderno."
            },
            "mao": {
                "$ref": "#/components/schemas/QuadroPresencaPontoDto"
            },
            "segura": {
                "$ref": "#/components/schemas/QuadroPresencaSeguraDto"
            },
            "fio": {
                "$ref": "#/components/schemas/QuadroPresencaFioDto"
            }
        },
        "required": [
            "quadro",
            "cor",
            "mao",
            "segura",
            "fio"
        ],
        "additionalProperties": false,
        "description": "Presença ao vivo no quadro (`quadro-06`): efêmera, nunca gravada. O servidor só a retransmite;\nquem recebe confere o formato (`validators/quadro.presenca.ts`)."
    },
    "QuadroPresencaEnviarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "apenasMestre": {
                "type": "boolean",
                "description": "Mão num item \"Só eu vejo\": só o mestre recebe."
            },
            "presenca": {
                "$ref": "#/components/schemas/QuadroPresencaDto"
            }
        },
        "required": [
            "campanhaId",
            "presenca"
        ],
        "additionalProperties": false,
        "description": "Entrada do canal de presença; `presenca: null` é a saída do quadro."
    },
    "QuadroPresencaRecebidaDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "conexaoId": {
                "type": "string"
            },
            "usuarioId": {
                "type": "number"
            },
            "papel": {
                "type": "string",
                "enum": [
                    "MESTRE",
                    "JOGADOR",
                    "ESPECTADOR"
                ]
            },
            "presenca": {
                "$ref": "#/components/schemas/QuadroPresencaDto",
                "description": "`null` é a saída. Com `privada`, a mão está num item \"Só eu vejo\": só o mestre recebe o\nconteúdo, e os demais, `null` — a pessoa continua ali, sem mão."
            },
            "privada": {
                "type": "boolean"
            }
        },
        "required": [
            "campanhaId",
            "conexaoId",
            "usuarioId",
            "papel",
            "presenca"
        ],
        "additionalProperties": false,
        "description": "Presença retransmitida, com a identidade que o servidor conhece."
    },
    "QuadroPresencaPedirDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId"
        ],
        "additionalProperties": false,
        "description": "Quem chega pede que os presentes se anunciem."
    },
    "RolagemRegistrarDto": {
        "type": "object",
        "properties": {
            "rotulo": {
                "type": "string"
            },
            "formula": {
                "type": "string",
                "description": "Expressão de dados usada na rolagem (ex.: `2d6+3[Físico]`), exibida como legenda discreta no\nhistórico/feed. `null` quando quem registra não a informa. O teste direto de NPC envia a\nfórmula completa, incluindo Nível, ajustes e dados de Competência."
            },
            "visibilidade": {
                "type": "string",
                "enum": [
                    "PUBLICA",
                    "PRIVADA"
                ]
            },
            "resultado": {
                "type": "object",
                "additionalProperties": true
            }
        },
        "required": [
            "rotulo",
            "formula",
            "visibilidade",
            "resultado"
        ],
        "additionalProperties": false,
        "description": "Entrada do registro de uma rolagem — o `fichaId` vem da rota (`@Param`, injetado no DTO pela\ncontroller). `visibilidade` decide quem além do autor enxerga a rolagem (`PUBLICA` = todos os\nmembros da campanha; `PRIVADA` = autor + mestre). Para NPC, a service sempre força `PRIVADA`."
    },
    "RolagemFichaRegistrarDto": {
        "type": "object",
        "properties": {
            "fichaId": {
                "type": "number"
            },
            "rotulo": {
                "type": "string"
            },
            "formula": {
                "type": "string"
            },
            "visibilidade": {
                "type": "string",
                "enum": [
                    "PUBLICA",
                    "PRIVADA"
                ]
            },
            "resultado": {
                "type": "object",
                "additionalProperties": true
            }
        },
        "required": [
            "fichaId",
            "rotulo",
            "formula",
            "visibilidade",
            "resultado"
        ],
        "additionalProperties": false,
        "description": "Rolagem de uma ficha, com o `fichaId` que a controller tirou da rota."
    },
    "RolagemAvulsoRegistrarDto": {
        "type": "object",
        "properties": {
            "encontroId": {
                "type": "number"
            },
            "combatenteId": {
                "type": "number"
            },
            "rotulo": {
                "type": "string"
            },
            "formula": {
                "type": "string"
            },
            "visibilidade": {
                "type": "string",
                "enum": [
                    "PUBLICA",
                    "PRIVADA"
                ]
            },
            "resultado": {
                "type": "object",
                "additionalProperties": true
            }
        },
        "required": [
            "encontroId",
            "combatenteId",
            "rotulo",
            "formula",
            "visibilidade",
            "resultado"
        ],
        "additionalProperties": false,
        "description": "Entrada de uma rolagem livre atribuída a um combatente avulso do encontro."
    },
    "RolagemCampanhaAvulsaRegistrarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "rotulo": {
                "type": "string"
            },
            "formula": {
                "type": "string"
            },
            "visibilidade": {
                "type": "string",
                "enum": [
                    "PUBLICA",
                    "PRIVADA"
                ]
            },
            "resultado": {
                "type": "object",
                "additionalProperties": true
            }
        },
        "required": [
            "campanhaId",
            "rotulo",
            "formula",
            "visibilidade",
            "resultado"
        ],
        "additionalProperties": false,
        "description": "Rolagem livre do mestre diretamente na campanha, sem ficha nem combatente de encontro."
    },
    "RolagemResumoDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "fichaId": {
                "type": "number"
            },
            "encontroCombatenteId": {
                "type": "number"
            },
            "campanhaId": {
                "type": "number"
            },
            "usuarioId": {
                "type": "number"
            },
            "nomeAutor": {
                "type": "string"
            },
            "nomeFicha": {
                "type": "string",
                "description": "Nome da ficha autora ou do combatente avulso. `null` significa rolagem avulsa do mestre na\ncampanha ou identidade reservada — `identidadeReservada` distingue as duas origens."
            },
            "rotulo": {
                "type": "string"
            },
            "formula": {
                "type": "string"
            },
            "visibilidade": {
                "type": "string",
                "enum": [
                    "PUBLICA",
                    "PRIVADA"
                ]
            },
            "resultado": {
                "type": "object",
                "additionalProperties": true
            },
            "createdDate": {
                "type": "string"
            },
            "corFicha": {
                "type": "string",
                "description": "Cor de identidade visual da ficha autora (m3-61) — \"pega carona\" no mesmo `JOIN ficha` que já\nresolve `nomeFicha` (`RolagemRepository`). `null` sem cor definida: quem exibe cai no\n`--accent` de quem visualiza (`var(--cor-ficha, var(--accent))`)."
            },
            "identidadeReservada": {
                "type": "boolean",
                "description": "Origem de ficha reservada no recorte vigente; distingue-a da rolagem avulsa do mestre."
            }
        },
        "required": [
            "id",
            "fichaId",
            "encontroCombatenteId",
            "campanhaId",
            "usuarioId",
            "nomeAutor",
            "nomeFicha",
            "rotulo",
            "formula",
            "visibilidade",
            "resultado",
            "createdDate",
            "corFicha"
        ],
        "additionalProperties": false,
        "description": "Item de listagem/feed — usado tanto pelo histórico da ficha (`GET /ficha/:id/rolagem`) quanto\npelo feed da campanha (`GET /campanha/:id/rolagem`) e como saída do próprio registro. `nomeAutor`/\n`nomeFicha` vêm de `JOIN` (nunca duplicados como coluna). A service aplica a reserva vigente\nda identidade sem alterar os registros originais.\n`createdDate` chega como string ISO (serialização padrão do `StandardResponse` sobre `Date`)."
    },
    "RolagemRecortesAlteradosDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId"
        ],
        "additionalProperties": false,
        "description": "Invalida o feed sem revelar qual ficha mudou de identidade autorizada."
    },
    "RolagemFichaCampanhasListarDto": {
        "type": "object",
        "properties": {
            "fichaId": {
                "type": "number"
            }
        },
        "required": [
            "fichaId"
        ],
        "additionalProperties": false,
        "description": "Campanhas históricas que contêm rolagens ainda ativas desta ficha."
    },
    "RolagemFichaRecortesInvalidarDto": {
        "type": "object",
        "properties": {
            "fichaId": {
                "type": "number"
            },
            "campanhaIds": {
                "type": "array",
                "items": {
                    "type": "number"
                }
            }
        },
        "required": [
            "fichaId"
        ],
        "additionalProperties": false,
        "description": "Atualiza todos os feeds históricos e os vínculos atuais afetados por uma ficha."
    },
    "RolagemIdentidadeRecortarDto": {
        "type": "object",
        "properties": {
            "rolagens": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/RolagemResumoDto"
                }
            },
            "usuarioId": {
                "type": "number"
            }
        },
        "required": [
            "rolagens",
            "usuarioId"
        ],
        "additionalProperties": false,
        "description": "Recorte da identidade de um lote; null representa sempre a projeção de espectador."
    },
    "RolagemExclusaoIdentidadeRecortarDto": {
        "type": "object",
        "properties": {
            "rolagem": {
                "$ref": "#/components/schemas/RolagemExcluidaDto"
            },
            "usuarioId": {
                "type": "number"
            }
        },
        "required": [
            "rolagem",
            "usuarioId"
        ],
        "additionalProperties": false,
        "description": "Recorte do payload mínimo de exclusão para o observador."
    },
    "RolagemHistoricoListarDto": {
        "type": "object",
        "properties": {
            "fichaId": {
                "type": "number"
            },
            "pagina": {
                "type": "number"
            },
            "itensPorPagina": {
                "type": "number"
            }
        },
        "required": [
            "fichaId",
            "pagina",
            "itensPorPagina"
        ],
        "additionalProperties": false,
        "description": "Entrada da listagem do histórico de uma ficha — o `fichaId` vem do `@Param`. Exige permissão de\n**visualização** da ficha (§14, reusa `FichaService.recuperarFicha` — quem pode ver a ficha pode\nver o histórico dela). Paginado (`executarConsultaPaginada`, §10.5), mais recente primeiro."
    },
    "RolagemFeedListarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "limite": {
                "type": "number",
                "description": "Quantas trazer, das mais recentes."
            }
        },
        "required": [
            "campanhaId",
            "limite"
        ],
        "additionalProperties": false,
        "description": "Entrada da listagem do feed de uma campanha — o `campanhaId` vem do `@Param`. Exige ser\n**membro** da campanha (mesmo gate de `FichaService.listarFichas`); o recorte de visibilidade\n(`PRIVADA` só para o autor ou o mestre) é resolvido na service/repository, nunca no frontend."
    },
    "RolagemFeedMembroListarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "usuarioId": {
                "type": "number"
            },
            "ehMestre": {
                "type": "boolean"
            },
            "limite": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId",
            "usuarioId",
            "ehMestre",
            "limite"
        ],
        "additionalProperties": false,
        "description": "O feed que um membro vê — `ehMestre` já resolvido pela service (papel do solicitante)."
    },
    "RolagemFeedPublicoListarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "pagina": {
                "type": "number"
            },
            "itensPorPagina": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId",
            "pagina",
            "itensPorPagina"
        ],
        "additionalProperties": false,
        "description": "Listagem **paginada** de rolagens `PUBLICA` de uma campanha (m8-02) —\nalimenta o painel de espectador e a prévia de jogador (`shared/dtos/campanha`). Diferente de\n`RolagemFeedMembroListarDto` (feed sem página, com as mais recentes até o `limite`, inclui\n`PRIVADA` do autor/mestre): aqui o recorte é sempre e só `PUBLICA`, qualquer que seja quem\npede — por isso não carrega `usuarioId`/`ehMestre`."
    },
    "RolagemExcluirDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Entrada da exclusão de uma rolagem — o `id` vem do `@Param`. Só o `ADMIN` (papel global da conta,\n`TipoUsuarioEnum`) exclui; a exclusão é soft delete (`is_deleted`), nunca física."
    },
    "RolagemExclusaoRecuperarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "A rolagem que vai ser excluída, lida antes para saber a sala do aviso."
    },
    "RolagemExcluidaDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "fichaId": {
                "type": "number"
            },
            "campanhaId": {
                "type": "number"
            },
            "visibilidade": {
                "type": "string",
                "enum": [
                    "PUBLICA",
                    "PRIVADA"
                ]
            }
        },
        "required": [
            "id",
            "fichaId",
            "campanhaId",
            "visibilidade"
        ],
        "additionalProperties": false,
        "description": "Saída da exclusão — também o payload de `rolagem:excluida` no tempo real. Carrega só o necessário\npara cada cliente tirar a rolagem da lista e para o gateway escolher a sala: nada do conteúdo\n(`resultado`, `rotulo`) viaja, então uma rolagem `PRIVADA` excluída não vaza para a sala cheia."
    },
    "RolagemMestreValidarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "usuarioId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId",
            "usuarioId"
        ],
        "additionalProperties": false,
        "description": "Quem vai rolar sem ficha própria tem de ser o mestre da campanha."
    },
    "RolagemMembroEventoValidarDto": {
        "type": "object",
        "properties": {
            "campanhaId": {
                "type": "number"
            },
            "usuarioId": {
                "type": "number"
            }
        },
        "required": [
            "campanhaId",
            "usuarioId"
        ],
        "additionalProperties": false,
        "description": "Quem recebe um aviso de rolagem tem de continuar na campanha; `null` é rolagem sem campanha."
    },
    "UsuarioCriarDto": {
        "type": "object",
        "properties": {
            "login": {
                "type": "string"
            },
            "senha": {
                "type": "string"
            },
            "nome": {
                "type": "string"
            }
        },
        "required": [
            "login",
            "senha",
            "nome"
        ],
        "additionalProperties": false,
        "description": "Entrada de registro (`AutenticacaoService.registrar`). A `senha` chega em claro e é\nencriptada (bcrypt) na service antes de persistir."
    },
    "UsuarioCriadoDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "login": {
                "type": "string"
            },
            "nome": {
                "type": "string"
            }
        },
        "required": [
            "id",
            "login",
            "nome"
        ],
        "additionalProperties": false,
        "description": "Saída de registro — o usuário criado, **sem** a senha."
    },
    "UsuarioAutenticarDto": {
        "type": "object",
        "properties": {
            "login": {
                "type": "string"
            },
            "senha": {
                "type": "string"
            }
        },
        "required": [
            "login",
            "senha"
        ],
        "additionalProperties": false,
        "description": "Entrada de login (`AutenticacaoService.autenticar`) — credenciais."
    },
    "UsuarioAutenticadoDto": {
        "type": "object",
        "properties": {
            "token": {
                "type": "string"
            },
            "id": {
                "type": "number"
            },
            "login": {
                "type": "string"
            },
            "nome": {
                "type": "string"
            },
            "tipo": {
                "type": "string",
                "enum": [
                    "NORMAL",
                    "ADMIN",
                    "TESTER"
                ]
            }
        },
        "required": [
            "token",
            "id",
            "login",
            "nome",
            "tipo"
        ],
        "additionalProperties": false,
        "description": "Saída de login — o JWT emitido + os dados básicos do usuário, **sem** a senha."
    },
    "UsuarioAdministrativoCriarDto": {
        "type": "object",
        "properties": {
            "login": {
                "type": "string"
            },
            "senha": {
                "type": "string"
            },
            "nome": {
                "type": "string"
            },
            "tipo": {
                "type": "string",
                "enum": [
                    "NORMAL",
                    "ADMIN",
                    "TESTER"
                ]
            }
        },
        "required": [
            "login",
            "senha",
            "nome",
            "tipo"
        ],
        "additionalProperties": false,
        "description": "Entrada administrativa de criação de conta, com escolha explícita do tipo."
    },
    "UsuarioLoginRecuperarDto": {
        "type": "object",
        "properties": {
            "login": {
                "type": "string"
            }
        },
        "required": [
            "login"
        ],
        "additionalProperties": false,
        "description": "Entrada interna de busca de usuário pelo `login` (validação de duplicidade e login)."
    },
    "UsuarioSessaoRecuperarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Entrada interna da consulta leve de sessão usada pelo guard global."
    },
    "UsuarioSessaoDto": {
        "type": "object",
        "properties": {
            "tipo": {
                "type": "string",
                "enum": [
                    "NORMAL",
                    "ADMIN",
                    "TESTER"
                ]
            },
            "tokenVersao": {
                "type": "number"
            },
            "isDeleted": {
                "type": "boolean"
            }
        },
        "required": [
            "tipo",
            "tokenVersao",
            "isDeleted"
        ],
        "additionalProperties": false,
        "description": "Estado atual da sessão persistida, consultado a cada requisição autenticada."
    },
    "UsuarioRecuperarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Entrada de recuperação individual do usuário (m2-03 — perfil self-service). O `id` vem do\nJWT (`@ActiveUser().sub`), injetado no DTO pela controller — nunca primitivo solto."
    },
    "UsuarioRecuperadoDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "login": {
                "type": "string"
            },
            "nome": {
                "type": "string"
            },
            "tipo": {
                "type": "string",
                "enum": [
                    "NORMAL",
                    "ADMIN",
                    "TESTER"
                ]
            }
        },
        "required": [
            "id",
            "login",
            "nome",
            "tipo"
        ],
        "additionalProperties": false,
        "description": "Saída do perfil do usuário autenticado (m2-03) — os dados públicos, **sem** a senha."
    },
    "UsuarioSenhaAlterarDto": {
        "type": "object",
        "properties": {
            "senhaAtual": {
                "type": "string"
            },
            "novaSenha": {
                "type": "string"
            }
        },
        "required": [
            "senhaAtual",
            "novaSenha"
        ],
        "additionalProperties": false,
        "description": "Entrada pública da troca da própria senha (m2-03): a `senhaAtual` (validada por\n`bcrypt.compare` na service) e a `novaSenha` (encriptada antes de persistir). Complemento\n`Senha` inteiro antes do verbo (CONVENTIONS / skill `dto-conventions`)."
    },
    "UsuarioSenhaAlteradaDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "login": {
                "type": "string"
            },
            "nome": {
                "type": "string"
            }
        },
        "required": [
            "id",
            "login",
            "nome"
        ],
        "additionalProperties": false,
        "description": "Saída da troca de senha — os dados públicos do usuário, **sem** a senha."
    },
    "UsuarioPerfilAlterarDto": {
        "type": "object",
        "properties": {
            "nome": {
                "type": "string"
            },
            "login": {
                "type": "string"
            }
        },
        "required": [
            "nome",
            "login"
        ],
        "additionalProperties": false,
        "description": "Entrada pública da alteração dos dados de perfil do próprio usuário autenticado (m2-11):\n`nome` e `login`. Complemento `Perfil` inteiro antes do verbo (CONVENTIONS / skill\n`dto-conventions`). O `id` vem do JWT (`@ActiveUser().sub`), nunca do corpo."
    },
    "UsuarioPerfilAlteradoDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "login": {
                "type": "string"
            },
            "nome": {
                "type": "string"
            }
        },
        "required": [
            "id",
            "login",
            "nome"
        ],
        "additionalProperties": false,
        "description": "Saída da alteração de perfil — os dados públicos do usuário, **sem** a senha."
    },
    "UsuarioExcluirDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Entrada da exclusão (soft delete) da própria conta (m2-11). O `id` vem do JWT\n(`@ActiveUser().sub`), injetado no DTO pela controller — nunca primitivo solto."
    },
    "UsuarioListarDto": {
        "type": "object",
        "properties": {
            "pagina": {
                "type": "number"
            },
            "itensPorPagina": {
                "type": "number"
            },
            "ordenarPor": {
                "type": "string"
            },
            "direcao": {
                "type": "string",
                "enum": [
                    "ASC",
                    "DESC"
                ]
            },
            "allRows": {
                "type": "boolean"
            },
            "login": {
                "type": "string"
            },
            "nome": {
                "type": "string"
            },
            "busca": {
                "type": "string"
            },
            "tipo": {
                "type": "string",
                "enum": [
                    "NORMAL",
                    "ADMIN",
                    "TESTER"
                ]
            },
            "situacao": {
                "type": "string",
                "enum": [
                    "ATIVOS",
                    "EXCLUIDOS",
                    "TODOS"
                ]
            }
        },
        "required": [
            "pagina",
            "itensPorPagina",
            "ordenarPor",
            "direcao"
        ],
        "additionalProperties": false,
        "description": "Filtros e paginação da gestão administrativa de contas."
    },
    "UsuarioResumoDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "login": {
                "type": "string"
            },
            "nome": {
                "type": "string"
            },
            "tipo": {
                "type": "string",
                "enum": [
                    "NORMAL",
                    "ADMIN",
                    "TESTER"
                ]
            },
            "tipoDescricao": {
                "type": "string"
            },
            "isDeleted": {
                "type": "boolean"
            }
        },
        "required": [
            "id",
            "login",
            "nome",
            "tipo",
            "tipoDescricao",
            "isDeleted"
        ],
        "additionalProperties": false,
        "description": "Recorte de uma conta exibido na listagem administrativa."
    },
    "UsuarioListadosDto": {
        "type": "object",
        "properties": {
            "itens": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/UsuarioResumoDto"
                }
            },
            "totalItens": {
                "type": "number"
            },
            "paginaAtual": {
                "type": "number"
            },
            "totalPaginas": {
                "type": "number"
            }
        },
        "required": [
            "itens",
            "totalItens",
            "paginaAtual",
            "totalPaginas"
        ],
        "additionalProperties": false,
        "description": "Resultado paginado da listagem administrativa."
    },
    "UsuarioReativarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Entrada interna para reverter o soft delete de uma conta."
    },
    "UsuarioReativadoDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "login": {
                "type": "string"
            },
            "nome": {
                "type": "string"
            }
        },
        "required": [
            "id",
            "login",
            "nome"
        ],
        "additionalProperties": false,
        "description": "Conta reativada, sem qualquer dado de senha."
    },
    "UsuarioTipoAlterarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "tipo": {
                "type": "string",
                "enum": [
                    "NORMAL",
                    "ADMIN",
                    "TESTER"
                ]
            }
        },
        "required": [
            "id",
            "tipo"
        ],
        "additionalProperties": false,
        "description": "Entrada administrativa para alterar o tipo de uma conta ativa."
    },
    "UsuarioTipoAlteradoDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "login": {
                "type": "string"
            },
            "nome": {
                "type": "string"
            },
            "tipo": {
                "type": "string",
                "enum": [
                    "NORMAL",
                    "ADMIN",
                    "TESTER"
                ]
            },
            "tipoDescricao": {
                "type": "string"
            }
        },
        "required": [
            "id",
            "login",
            "nome",
            "tipo",
            "tipoDescricao"
        ],
        "additionalProperties": false,
        "description": "Conta retornada depois da troca administrativa de tipo."
    },
    "UsuarioSenhaResetarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "novaSenha": {
                "type": "string"
            }
        },
        "required": [
            "id",
            "novaSenha"
        ],
        "additionalProperties": false,
        "description": "Entrada administrativa para redefinir a senha sem exigir a senha atual."
    },
    "UsuarioSenhaResetadaDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "login": {
                "type": "string"
            },
            "nome": {
                "type": "string"
            }
        },
        "required": [
            "id",
            "login",
            "nome"
        ],
        "additionalProperties": false,
        "description": "Confirmação pública da redefinição de senha, sem expor senha ou hash."
    },
    "UsuarioAdminAtivoContarDto": {
        "type": "object",
        "properties": {
            "idExcluido": {
                "type": "number"
            }
        },
        "additionalProperties": false,
        "description": "Filtro interno da contagem de administradores ativos."
    },
    "UsuarioTipoContarDto": {
        "type": "object",
        "properties": {
            "tipo": {
                "type": "string",
                "enum": [
                    "NORMAL",
                    "ADMIN",
                    "TESTER"
                ]
            }
        },
        "required": [
            "tipo"
        ],
        "additionalProperties": false,
        "description": "Quantas contas há de um tipo."
    },
    "UsuarioTokenRevogarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Desconecta a conta de todos os aparelhos."
    },
    "UsuarioLoginValidarDto": {
        "type": "object",
        "properties": {
            "login": {
                "type": "string"
            },
            "id": {
                "type": "number"
            }
        },
        "required": [
            "login"
        ],
        "additionalProperties": false,
        "description": "O login que se quer usar e, numa alteração, a conta que já pode tê-lo."
    },
    "UsuarioImpersonarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Entrada administrativa para substituir a sessão atual pela identidade da conta alvo."
    },
    "UsuarioIdentidadeSessaoDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "login": {
                "type": "string"
            },
            "nome": {
                "type": "string"
            },
            "tipo": {
                "type": "string",
                "enum": [
                    "NORMAL",
                    "ADMIN",
                    "TESTER"
                ]
            },
            "tokenVersao": {
                "type": "number"
            }
        },
        "required": [
            "id",
            "login",
            "nome",
            "tipo",
            "tokenVersao"
        ],
        "additionalProperties": false,
        "description": "Identidade persistida necessária para emitir uma sessão, sem senha ou hash."
    },
    "UsuarioPassagemCriadaDto": {
        "type": "object",
        "properties": {
            "codigo": {
                "type": "string"
            }
        },
        "required": [
            "codigo"
        ],
        "additionalProperties": false,
        "description": "Código de uso único que abre o outro site com a mesma conta (m13-04). Vale 1 minuto."
    },
    "UsuarioPassagemTrocarDto": {
        "type": "object",
        "properties": {
            "codigo": {
                "type": "string"
            }
        },
        "required": [
            "codigo"
        ],
        "additionalProperties": false,
        "description": "Entrada da troca do código por uma sessão própria do site que o recebeu."
    },
    "UsuarioPassagemAcessoValidarDto": {
        "type": "object",
        "properties": {
            "tipo": {
                "type": "string",
                "enum": [
                    "NORMAL",
                    "ADMIN",
                    "TESTER"
                ]
            }
        },
        "required": [
            "tipo"
        ],
        "additionalProperties": false,
        "description": "O tipo da conta que pede ou gasta uma passagem."
    },
    "VidaMudarDto": {
        "type": "object",
        "properties": {
            "estado": {
                "$ref": "#/components/schemas/AgenteEstadoDto"
            },
            "calculado": {
                "type": "object",
                "additionalProperties": true
            },
            "valor": {
                "type": "number",
                "description": "Já com as resistências e as reduções."
            }
        },
        "required": [
            "estado",
            "calculado",
            "valor"
        ],
        "additionalProperties": false,
        "description": "Entrada de `aplicarGolpe` e de `aplicarCura`."
    },
    "GolpeAplicadoDto": {
        "type": "object",
        "properties": {
            "mudancas": {
                "type": "array",
                "items": {
                    "oneOf": [
                        {
                            "$ref": "#/components/schemas/MudancaDefinirDto"
                        },
                        {
                            "$ref": "#/components/schemas/MudancaSomarDto"
                        },
                        {
                            "$ref": "#/components/schemas/MudancaPorDto"
                        },
                        {
                            "$ref": "#/components/schemas/MudancaAlterarDto"
                        },
                        {
                            "$ref": "#/components/schemas/MudancaTirarDto"
                        },
                        {
                            "$ref": "#/components/schemas/MudancaOrdenarDto"
                        }
                    ]
                }
            },
            "daVidaExtra": {
                "type": "number",
                "description": "Quanto a Vida extra segurou."
            },
            "anestesiado": {
                "type": "boolean",
                "description": "A Anestesia segura o dano até o fim dela."
            },
            "lesao": {
                "type": "string",
                "enum": [
                    "LEVE",
                    "GRAVE",
                    "MORTAL"
                ]
            },
            "vidaDepois": {
                "type": "number"
            }
        },
        "required": [
            "mudancas",
            "daVidaExtra",
            "anestesiado",
            "lesao",
            "vidaDepois"
        ],
        "additionalProperties": false
    },
    "ComCodigoDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "string"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Tudo que mora numa lista da ficha tem código próprio, criado por quem o pôs."
    },
    "AgenteFormacaoDto": {
        "type": "object",
        "properties": {
            "classe": {
                "type": "string",
                "enum": [
                    "COMBATENTE",
                    "ESPECIALISTA",
                    "SUPORTE",
                    "EXPERIMENTO_BESTIAL",
                    "EXPERIMENTO_ARTIFICIAL",
                    "EXPERIMENTO_HIBRIDO"
                ]
            },
            "arquetipo": {
                "type": "string",
                "enum": [
                    "GUERREIRO",
                    "ARTILHEIRO",
                    "VANGUARDA",
                    "ENGENHEIRO",
                    "ASSASSINO",
                    "ANALISTA",
                    "PARAMEDICO",
                    "DIPLOMATA",
                    "COMANDANTE"
                ],
                "description": "`null` nos Experimentos, que abdicam do arquétipo."
            }
        },
        "required": [
            "classe",
            "arquetipo"
        ],
        "additionalProperties": false
    },
    "AgentePersonalidadeDto": {
        "type": "object",
        "properties": {
            "palavra": {
                "type": "string"
            },
            "significado": {
                "type": "string"
            },
            "estagios": {
                "type": "array",
                "items": {
                    "type": "object",
                    "additionalProperties": true
                }
            }
        },
        "required": [
            "palavra",
            "significado",
            "estagios"
        ],
        "additionalProperties": false,
        "description": "A palavra, a frase que a explica e a habilidade dela, com um estágio por Fortificação."
    },
    "AgenteOrigemDto": {
        "type": "object",
        "properties": {
            "nome": {
                "type": "string"
            },
            "area": {
                "type": "array",
                "items": {
                    "type": "string"
                },
                "description": "Os assuntos da Área."
            },
            "areaExtra": {
                "type": "array",
                "items": {
                    "type": "string"
                },
                "description": "A Área que Amaldiçoado pelo Passado dá."
            },
            "cicatriz": {
                "type": "object",
                "additionalProperties": true
            }
        },
        "required": [
            "nome",
            "area",
            "cicatriz"
        ],
        "additionalProperties": false
    },
    "HabilidadePersonalizadaDto": {
        "type": "object",
        "properties": {
            "nome": {
                "type": "string"
            },
            "texto": {
                "type": "string"
            },
            "custo": {
                "type": "number"
            },
            "momento": {
                "type": "string",
                "enum": [
                    "PREPARACAO",
                    "INTENSIFICACAO",
                    "REFINAMENTO",
                    "REACAO",
                    "PASSIVA"
                ]
            },
            "bonus": {
                "type": "array",
                "items": {
                    "type": "object",
                    "additionalProperties": true
                }
            },
            "peculiaridade": {
                "type": "boolean",
                "description": "A Peculiaridade do Experimento."
            }
        },
        "required": [
            "nome",
            "texto",
            "custo",
            "momento",
            "bonus"
        ],
        "additionalProperties": false,
        "description": "Habilidade inventada na mesa: o texto e os números moram na ficha."
    },
    "AgenteHabilidadeDto": {
        "type": "object",
        "properties": {
            "habilidade": {
                "type": "string",
                "enum": [
                    "ABRIR_CABECAS",
                    "COURO_GROSSO",
                    "ESCUDO_HUMANO",
                    "ESTILO_LIVRE",
                    "GOLPE_ESMAGADOR",
                    "NA_BASE_DO_ODIO",
                    "RUPTURA",
                    "SACUDIR",
                    "VEM_PRA_CIMA",
                    "FORCA_BRUTA",
                    "COLADO",
                    "CONTRA_ATAQUE",
                    "EMENDAR",
                    "GOLPE_CERTEIRO",
                    "MUNICAO_EFICIENTE",
                    "PISTOLEIRO",
                    "RICOCHETE",
                    "TREINAMENTO_AVANCADO",
                    "VIGILIA",
                    "TANQUE",
                    "JOGO_DE_CORPO",
                    "MURALHA",
                    "NAO_VOU_CAIR",
                    "PELE_DE_FERRO",
                    "ANALISE_DE_CAMPO",
                    "CAMUFLAGEM_RAPIDA",
                    "DEDUCAO",
                    "ECLETICO",
                    "ENGENHOSIDADE",
                    "FISICA_APLICADA",
                    "INTERFERENCIA_CALCULADA",
                    "INVESTIGADOR_NATO",
                    "SEGUNDA_CHANCE",
                    "MODIFICACAO_IMPROVISADA",
                    "EXPLOSIVO_CASEIRO",
                    "PAIOL",
                    "REFORCO",
                    "SOBRECARREGAR",
                    "INSTINTO_ASSASSINO",
                    "GATUNO",
                    "PREDADOR_INVISIVEL",
                    "PRESSENTIMENTO",
                    "SOMBRA",
                    "MENTE_AFIADA",
                    "CLASSIFICACAO_DE_CAMPO",
                    "CONTROLE_DE_VARIAVEIS",
                    "ENCICLOPEDIA_VIVA",
                    "OLHO_CLINICO",
                    "COMPETENTE",
                    "ELOQUENCIA_PERSUASIVA",
                    "INCENTIVO",
                    "INSPIRADOR_NATO",
                    "MARCAR_ALVO",
                    "MOTIVACAO",
                    "PLANEJAMENTO_TATICO",
                    "SEMPRE_PREPARADO",
                    "SOCORRO_IMEDIATO",
                    "CURANDEIRO",
                    "AUTOPRESERVACAO",
                    "ESTANCAR",
                    "RESPOSTA_RAPIDA",
                    "TECNICO_DE_EMERGENCIA",
                    "TOM_CERTO",
                    "ACESSO_PRIVILEGIADO",
                    "CARTA_NA_MESA",
                    "INTERVENCAO",
                    "QUEBRAR_A_VONTADE",
                    "COMANDO",
                    "ANALISE_TATICA",
                    "EXTRAIR_POTENCIAL",
                    "FORMACAO_TATICA",
                    "RECUAR",
                    "MUSCULATURA_DE_IMPACTO",
                    "ARREMESSO_BRUTAL",
                    "CARAPACA_EXCESSIVA",
                    "DILACERAR",
                    "REGENERACAO",
                    "SALTO_BESTIAL",
                    "MEMORIA_PERFEITA",
                    "ANOMALIA",
                    "COLAPSO",
                    "DESCARGA_ELETRICA",
                    "PANE",
                    "ESTATICA",
                    "TRANSFUSAO",
                    "CONEXAO_BIZARRA",
                    "ENXERTO",
                    "EXOESQUELETO",
                    "FLUIDO_MEDICINAL",
                    "MUTAVEL",
                    "ADAPTAR_SE",
                    "ATAQUE_CALCULADO",
                    "ATAQUE_DUPLO",
                    "CARREGAR_FERIDO",
                    "COMBATER_COM_DUAS_ARMAS",
                    "DESENGAJAR",
                    "ESFORCO_EXTRA",
                    "EVASAO",
                    "FINTAR",
                    "GOLPE_CRITICO",
                    "GOLPE_DE_OPORTUNIDADE",
                    "GUARDA",
                    "INABALAVEL",
                    "LABIA",
                    "MAOS_RAPIDAS",
                    "MIRA_RELAMPAGO",
                    "MIMADO",
                    "PASSOS_FURTIVOS",
                    "PRIMEIROS_SOCORROS",
                    "QUEIMA_ROUPA",
                    "REDE_DE_CONEXOES",
                    "REPOSICIONAR",
                    "RESISTIR_A_DOR",
                    "SANGUE_FRIO",
                    "TOMAR_INICIATIVA",
                    "ULTIMO_ESFORCO"
                ]
            },
            "personalizado": {
                "$ref": "#/components/schemas/HabilidadePersonalizadaDto"
            },
            "nivel": {
                "type": "number",
                "description": "Nível da melhoria com que ela veio; ausente em quem a ganhou de outro jeito."
            },
            "id": {
                "type": "string"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "Uma habilidade da ficha: do livro, só pelo código, ou inventada."
    },
    "ItemPersonalizadoDto": {
        "type": "object",
        "properties": {
            "nome": {
                "type": "string"
            },
            "texto": {
                "type": "string"
            },
            "peso": {
                "type": "number"
            },
            "custo": {
                "type": "number"
            },
            "bonus": {
                "type": "array",
                "items": {
                    "type": "object",
                    "additionalProperties": true
                },
                "description": "Valem só com o item em uso e inteiro."
            },
            "ataque": {
                "type": "object",
                "additionalProperties": true,
                "description": "Só em quem ataca."
            }
        },
        "required": [
            "nome",
            "texto",
            "peso",
            "custo",
            "bonus"
        ],
        "additionalProperties": false
    },
    "AgenteItemDto": {
        "type": "object",
        "properties": {
            "item": {
                "type": "string",
                "enum": [
                    "ACESSORIO_DE_COMBATE",
                    "ARMA_LEVE",
                    "ARMA_MEDIANA",
                    "ARMA_GRANDE",
                    "ARMA_PESADA",
                    "GRANADA_DE_MAO",
                    "GRANADA_DE_FRAGMENTACAO",
                    "GRANADA_DE_IMPACTO",
                    "GRANADA_INCENDIARIA",
                    "MOLOTOV",
                    "GRANADA_DE_CONGELAMENTO",
                    "GRANADA_DE_FUMACA",
                    "SUCATA_DE_EXPLOSIVOS",
                    "PISTOLA",
                    "SUBMETRALHADORA",
                    "ESCOPETA",
                    "FUZIL_DE_ASSALTO",
                    "BALESTRA",
                    "RIFLE_DE_PRECISAO",
                    "METRALHADORA",
                    "MUNICAO_9MM",
                    "MUNICAO_10MM",
                    "CARTUCHOS_12GA",
                    "MUNICAO_5_56MM",
                    "MUNICAO_7_62MM",
                    "MUNICAO_12_7MM",
                    "VIROTES",
                    "CELULAS_DE_PLASMA",
                    "TANQUE_DE_PROPANO",
                    "GASOLINA",
                    "MISSIL",
                    "COLETE_LEVE",
                    "COLETE_TATICO",
                    "COLETE_DE_KEVLAR",
                    "ROUPA_ANTI_QUIMICO",
                    "ARMADURA_PESADA",
                    "ESCUDO_LEVE",
                    "ESCUDO_MEDIO",
                    "ESCUDO_PESADO",
                    "ESCUDO_BARREIRA_MOVEL",
                    "QUEBRA_ATOMOS",
                    "LANCA_CHAMAS",
                    "TORRETA",
                    "MOTOSSERRA",
                    "BAZUCA",
                    "POCHETE",
                    "MOCHILA_PEQUENA",
                    "MOCHILA_MEDIANA",
                    "MOCHILA_CARGUEIRA",
                    "REFEICAO",
                    "RACAO_ENERGETICA",
                    "REFEICAO_PROTEICA",
                    "REFEICAO_COMPLETA",
                    "ENERGETICO_SIMPLES",
                    "ENERGETICO_REFORCADO",
                    "ENERGETICO_CONCENTRADO",
                    "PILULA_DE_ADRENALINA",
                    "ADESIVO_DE_LIBERACAO_LENTA",
                    "CARGA_VITAL",
                    "CONFORTO_PESSOAL",
                    "TANQUE_DE_OXIGENIO",
                    "SINALIZADOR",
                    "ALGEMAS",
                    "CONTINGENCIA_VIVA",
                    "CORDA_COM_GANCHO",
                    "DISPOSITIVO_DE_DISTRACAO",
                    "EQUIPAMENTO_DE_DESCANSO",
                    "KIT_DE_REPARO",
                    "LOCKPICK",
                    "SENSOR_DE_MOVIMENTO",
                    "TRAVA_DE_PORTA",
                    "BANDOLEIRA",
                    "BINOCULOS",
                    "KIT_DE_TRANSMISSAO_DE_RADIO",
                    "LANTERNA",
                    "LANTERNA_TATICA",
                    "MASCARA_DE_RESPIRACAO",
                    "MEDIDOR_DE_CAMPO",
                    "OCULOS_DE_VISAO_NOTURNA",
                    "OCULOS_DE_VISAO_TERMICA",
                    "PONTO_DE_COMUNICACAO",
                    "RADIO_COMUNICADOR",
                    "ANCORA_MNEMONICA",
                    "FONES_DE_RUIDO_BRANCO",
                    "ESTOJO_DE_CONTENCAO",
                    "BANDAGEM",
                    "SPRAY_MEDICINAL",
                    "GEL_CICATRIZANTE",
                    "POMADA_MEDICA",
                    "KIT_MEDICO",
                    "REANIMADOR",
                    "MALHA_REGENERATIVA",
                    "UNIDADE_MEDICA_PORTATIL",
                    "ADRENALINA",
                    "AMPOLA_DE_ESTIMULO_NEUROLOGICO",
                    "ANALGESICO",
                    "ANESTESIA",
                    "CALMANTE",
                    "COMPRESSOR_DE_FERIDA",
                    "DESFIBRILADOR",
                    "ESTABILIZADOR_DE_LESAO",
                    "ESTERILIZANTE_MEDICINAL",
                    "ESTIMULANTE_POTENTE",
                    "INALADOR_MEDICINAL",
                    "KIT_DE_TRATAMENTO",
                    "MORFINA",
                    "SUPRESSOR_COGNITIVO",
                    "SOLUCAO_ENERGIZANTE"
                ]
            },
            "personalizado": {
                "$ref": "#/components/schemas/ItemPersonalizadoDto"
            },
            "apelido": {
                "type": "string",
                "description": "O nome que o agente dá a ele."
            },
            "gastos": {
                "type": "number",
                "description": "Cenas da munição, ou usos do item, já gastos da unidade aberta."
            },
            "inicial": {
                "type": "boolean",
                "description": "Veio no equipamento inicial."
            },
            "improvisada": {
                "type": "object",
                "additionalProperties": true,
                "description": "Modificação Improvisada: sai no fim da cena."
            },
            "irregular": {
                "type": "boolean",
                "description": "Passou do limite da Patente no fim da missão, e o agente ficou com ele."
            },
            "id": {
                "type": "string"
            },
            "quantidade": {
                "type": "number"
            },
            "modificacoes": {
                "type": "object",
                "additionalProperties": true
            },
            "emUso": {
                "type": "boolean",
                "description": "Em mãos, vestido ou ativo. Fora de uso, ele só pesa."
            },
            "quebrado": {
                "type": "boolean",
                "description": "Quebrado não tem efeito nenhum até o reparo."
            },
            "armaId": {
                "type": "string",
                "description": "Arma que usa esta munição."
            },
            "alvos": {
                "type": "array",
                "items": {
                    "type": "string",
                    "enum": [
                        "ACESSORIO_DE_COMBATE",
                        "ARMA_LEVE",
                        "ARMA_MEDIANA",
                        "ARMA_GRANDE",
                        "ARMA_PESADA",
                        "GRANADA_DE_MAO",
                        "GRANADA_DE_FRAGMENTACAO",
                        "GRANADA_DE_IMPACTO",
                        "GRANADA_INCENDIARIA",
                        "MOLOTOV",
                        "GRANADA_DE_CONGELAMENTO",
                        "GRANADA_DE_FUMACA",
                        "SUCATA_DE_EXPLOSIVOS",
                        "PISTOLA",
                        "SUBMETRALHADORA",
                        "ESCOPETA",
                        "FUZIL_DE_ASSALTO",
                        "BALESTRA",
                        "RIFLE_DE_PRECISAO",
                        "METRALHADORA",
                        "MUNICAO_9MM",
                        "MUNICAO_10MM",
                        "CARTUCHOS_12GA",
                        "MUNICAO_5_56MM",
                        "MUNICAO_7_62MM",
                        "MUNICAO_12_7MM",
                        "VIROTES",
                        "CELULAS_DE_PLASMA",
                        "TANQUE_DE_PROPANO",
                        "GASOLINA",
                        "MISSIL",
                        "COLETE_LEVE",
                        "COLETE_TATICO",
                        "COLETE_DE_KEVLAR",
                        "ROUPA_ANTI_QUIMICO",
                        "ARMADURA_PESADA",
                        "ESCUDO_LEVE",
                        "ESCUDO_MEDIO",
                        "ESCUDO_PESADO",
                        "ESCUDO_BARREIRA_MOVEL",
                        "QUEBRA_ATOMOS",
                        "LANCA_CHAMAS",
                        "TORRETA",
                        "MOTOSSERRA",
                        "BAZUCA",
                        "POCHETE",
                        "MOCHILA_PEQUENA",
                        "MOCHILA_MEDIANA",
                        "MOCHILA_CARGUEIRA",
                        "REFEICAO",
                        "RACAO_ENERGETICA",
                        "REFEICAO_PROTEICA",
                        "REFEICAO_COMPLETA",
                        "ENERGETICO_SIMPLES",
                        "ENERGETICO_REFORCADO",
                        "ENERGETICO_CONCENTRADO",
                        "PILULA_DE_ADRENALINA",
                        "ADESIVO_DE_LIBERACAO_LENTA",
                        "CARGA_VITAL",
                        "CONFORTO_PESSOAL",
                        "TANQUE_DE_OXIGENIO",
                        "SINALIZADOR",
                        "ALGEMAS",
                        "CONTINGENCIA_VIVA",
                        "CORDA_COM_GANCHO",
                        "DISPOSITIVO_DE_DISTRACAO",
                        "EQUIPAMENTO_DE_DESCANSO",
                        "KIT_DE_REPARO",
                        "LOCKPICK",
                        "SENSOR_DE_MOVIMENTO",
                        "TRAVA_DE_PORTA",
                        "BANDOLEIRA",
                        "BINOCULOS",
                        "KIT_DE_TRANSMISSAO_DE_RADIO",
                        "LANTERNA",
                        "LANTERNA_TATICA",
                        "MASCARA_DE_RESPIRACAO",
                        "MEDIDOR_DE_CAMPO",
                        "OCULOS_DE_VISAO_NOTURNA",
                        "OCULOS_DE_VISAO_TERMICA",
                        "PONTO_DE_COMUNICACAO",
                        "RADIO_COMUNICADOR",
                        "ANCORA_MNEMONICA",
                        "FONES_DE_RUIDO_BRANCO",
                        "ESTOJO_DE_CONTENCAO",
                        "BANDAGEM",
                        "SPRAY_MEDICINAL",
                        "GEL_CICATRIZANTE",
                        "POMADA_MEDICA",
                        "KIT_MEDICO",
                        "REANIMADOR",
                        "MALHA_REGENERATIVA",
                        "UNIDADE_MEDICA_PORTATIL",
                        "ADRENALINA",
                        "AMPOLA_DE_ESTIMULO_NEUROLOGICO",
                        "ANALGESICO",
                        "ANESTESIA",
                        "CALMANTE",
                        "COMPRESSOR_DE_FERIDA",
                        "DESFIBRILADOR",
                        "ESTABILIZADOR_DE_LESAO",
                        "ESTERILIZANTE_MEDICINAL",
                        "ESTIMULANTE_POTENTE",
                        "INALADOR_MEDICINAL",
                        "KIT_DE_TRATAMENTO",
                        "MORFINA",
                        "SUPRESSOR_COGNITIVO",
                        "SOLUCAO_ENERGIZANTE"
                    ]
                },
                "description": "O item escolhido em cada Compartimento desta mochila: um Medicinal e um Operacional."
            },
            "naPochete": {
                "type": "number",
                "description": "Quantas unidades estão na Pochete, fora do inventário."
            },
            "duasMaos": {
                "type": "boolean",
                "description": "O Acessório de Combate usado com as duas mãos."
            },
            "subtipo": {
                "type": "string",
                "enum": [
                    "CORTE",
                    "IMPACTO",
                    "PERFURACAO",
                    "FOGO",
                    "FRIO",
                    "ELETRICO",
                    "ACIDO",
                    "TOXICO"
                ],
                "description": "Subtipo Físico escolhido na compra da arma corpo a corpo."
            },
            "forjado": {
                "type": "boolean",
                "description": "Fragmento Forjado: o item saiu de graça, e as modificações custam o dobro."
            },
            "montado": {
                "type": "boolean",
                "description": "Explosivo montado com sucata: as modificações dele não olham a patente."
            },
            "heranca": {
                "type": "boolean",
                "description": "Item de herança: fora dos limites da patente."
            },
            "sobrecarregada": {
                "type": "string",
                "enum": [
                    "PESADA",
                    "REFORCADA",
                    "LETAL",
                    "PLASMA",
                    "EXPLOSIVA",
                    "ACIDA",
                    "CRIOGENICA",
                    "GALVANICA",
                    "SANGRAMENTO",
                    "VENENOSA",
                    "FERVENTE",
                    "CAUSTICA",
                    "ATORDOANTE",
                    "ELETRIFICADA",
                    "AKIMBO",
                    "BALANCEADA",
                    "EMPUNHADURA_SOFISTICADA",
                    "LACERANTE",
                    "TATICA",
                    "VELOZ",
                    "FURTIVA",
                    "POTENTE",
                    "DETONANTE",
                    "ESTILHACOS",
                    "ATORDOAMENTO",
                    "ADESIVA",
                    "AERODINAMICA",
                    "ESTABILIZADA",
                    "PERSISTENTE",
                    "POSICIONAVEL",
                    "POTENCIA",
                    "CALIBRE",
                    "MIRA_LASER",
                    "MIRA_DOT",
                    "ALCANCE",
                    "SILENCIADA",
                    "INSTAVEL",
                    "POLVORA_DENSA",
                    "MUNICAO_EXTRA",
                    "INCENDIARIA",
                    "PONTA_OCA",
                    "TOXICA",
                    "CONGELANTE",
                    "SUPRESSORA",
                    "SELANTE",
                    "PERFURANTE",
                    "BLINDADA",
                    "REVESTIDA",
                    "HAZMAT",
                    "ANTIBOMBAS",
                    "AJUSTADA",
                    "REVESTIMENTO_COGNITIVO",
                    "SINTONIZADOR_NEURAL",
                    "CAMUFLADA",
                    "ISOLANTE",
                    "DISFARCADA",
                    "COMBATIVO",
                    "ARREMESSO",
                    "ESPINHOS",
                    "FAZ_PARTE",
                    "COMPARTIMENTOS_EXTRAS",
                    "CAMADAS_EXTRAS",
                    "BOLSO_TATICO",
                    "COMPARTIMENTO_MEDICO",
                    "COMPARTIMENTO_OPERACIONAL"
                ],
                "description": "Sobrecarregar: a modificação com o efeito dobrado até o fim da cena."
            },
            "desativada": {
                "type": "string",
                "enum": [
                    "PESADA",
                    "REFORCADA",
                    "LETAL",
                    "PLASMA",
                    "EXPLOSIVA",
                    "ACIDA",
                    "CRIOGENICA",
                    "GALVANICA",
                    "SANGRAMENTO",
                    "VENENOSA",
                    "FERVENTE",
                    "CAUSTICA",
                    "ATORDOANTE",
                    "ELETRIFICADA",
                    "AKIMBO",
                    "BALANCEADA",
                    "EMPUNHADURA_SOFISTICADA",
                    "LACERANTE",
                    "TATICA",
                    "VELOZ",
                    "FURTIVA",
                    "POTENTE",
                    "DETONANTE",
                    "ESTILHACOS",
                    "ATORDOAMENTO",
                    "ADESIVA",
                    "AERODINAMICA",
                    "ESTABILIZADA",
                    "PERSISTENTE",
                    "POSICIONAVEL",
                    "POTENCIA",
                    "CALIBRE",
                    "MIRA_LASER",
                    "MIRA_DOT",
                    "ALCANCE",
                    "SILENCIADA",
                    "INSTAVEL",
                    "POLVORA_DENSA",
                    "MUNICAO_EXTRA",
                    "INCENDIARIA",
                    "PONTA_OCA",
                    "TOXICA",
                    "CONGELANTE",
                    "SUPRESSORA",
                    "SELANTE",
                    "PERFURANTE",
                    "BLINDADA",
                    "REVESTIDA",
                    "HAZMAT",
                    "ANTIBOMBAS",
                    "AJUSTADA",
                    "REVESTIMENTO_COGNITIVO",
                    "SINTONIZADOR_NEURAL",
                    "CAMUFLADA",
                    "ISOLANTE",
                    "DISFARCADA",
                    "COMBATIVO",
                    "ARREMESSO",
                    "ESPINHOS",
                    "FAZ_PARTE",
                    "COMPARTIMENTOS_EXTRAS",
                    "CAMADAS_EXTRAS",
                    "BOLSO_TATICO",
                    "COMPARTIMENTO_MEDICO",
                    "COMPARTIMENTO_OPERACIONAL"
                ],
                "description": "A que foi sobrecarregada e espera o teste de Intelecto: até lá, ela não faz nada."
            },
            "reforcado": {
                "type": "boolean",
                "description": "Reforço: +1 dado de dano até o fim da cena."
            }
        },
        "required": [
            "id",
            "quantidade",
            "modificacoes",
            "emUso"
        ],
        "additionalProperties": false,
        "description": "Um item da ficha: do livro, só pelo código, ou inventado."
    },
    "AgenteFragmentoDto": {
        "type": "object",
        "properties": {
            "nome": {
                "type": "string"
            },
            "forma": {
                "type": "string",
                "enum": [
                    "NA_CARNE",
                    "ACOPLADO",
                    "FORJADO"
                ],
                "description": "Escolhida na extração: é o único uso em que o Dom dele vale."
            },
            "efeito": {
                "type": "string",
                "description": "O gatilho e o jeito do Dom, escritos a partir da criatura."
            },
            "fome": {
                "type": "string"
            },
            "exigencia": {
                "type": "string"
            },
            "exigenciaQuebrada": {
                "type": "boolean",
                "description": "Só volta a aceitar a Fome depois do próximo descanso longo."
            },
            "usosCena": {
                "type": "number",
                "description": "Usos do Fenômeno nesta cena."
            },
            "id": {
                "type": "string"
            },
            "modulo": {
                "type": "string",
                "enum": [
                    "VII",
                    "VI",
                    "V",
                    "IV",
                    "III",
                    "II",
                    "I",
                    "ZERO"
                ]
            },
            "doms": {
                "type": "array",
                "items": {
                    "oneOf": [
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        }
                    ]
                }
            },
            "uso": {
                "type": "string",
                "enum": [
                    "NA_CARNE",
                    "ACOPLADO",
                    "FORJADO",
                    "SOLTO",
                    "NO_ESTOJO"
                ]
            },
            "formaNatural": {
                "type": "boolean",
                "description": "Usado do jeito que a criatura preferia: custa o Módulo anterior."
            },
            "desperto": {
                "type": "boolean",
                "description": "Fome cumprida e Exigência mantida."
            },
            "itemId": {
                "type": "string",
                "description": "Item em que está acoplado, que ele virou ou, no Estojo, o próprio Estojo."
            }
        },
        "required": [
            "id",
            "modulo",
            "doms",
            "uso"
        ],
        "additionalProperties": false,
        "description": "O que o jogador escreve e marca num fragmento. As contas só usam o que vem de fora daqui."
    },
    "AgenteAmplificadorDto": {
        "type": "object",
        "properties": {
            "usosCena": {
                "type": "number",
                "description": "Do segundo em diante, cada uso na cena pede o 1D6."
            },
            "id": {
                "type": "string"
            },
            "amplificador": {
                "type": "string",
                "enum": [
                    "CONDICIONAMENTO",
                    "CONSERVADOR",
                    "DEFESA",
                    "INTERPESSOAL",
                    "INVENTARIO",
                    "LETALIDADE",
                    "MUSCULAR",
                    "PRECISAO",
                    "REFLEXOS",
                    "RESILIENCIA",
                    "RESISTENTE",
                    "SINAPSES",
                    "VIDA"
                ]
            },
            "desligado": {
                "type": "boolean"
            }
        },
        "required": [
            "id",
            "amplificador"
        ],
        "additionalProperties": false
    },
    "AgenteCondicaoDto": {
        "type": "object",
        "properties": {
            "condicao": {
                "type": "string",
                "enum": [
                    "SANGRAMENTO",
                    "EM_CHAMAS",
                    "ENVENENADO",
                    "CORROIDO",
                    "ATORDOADO",
                    "ELETRIFICADO",
                    "ENRIJECIDO",
                    "IMOBILIZADO",
                    "VULNERAVEL",
                    "EXPOSTO",
                    "FLANQUEANDO",
                    "FRAGIL",
                    "ABALADO",
                    "AGARRADO",
                    "BREU",
                    "CAIDO",
                    "CANSADO",
                    "ENLOUQUECIDO",
                    "ESCURIDAO",
                    "CEGO",
                    "FURTIVO",
                    "HESITANTE",
                    "INCONSCIENTE",
                    "LENTO",
                    "SURDO",
                    "MORRENDO"
                ]
            },
            "acumulos": {
                "type": "number",
                "description": "Nas condições de dano e no Corroído."
            },
            "tipoDano": {
                "type": "string",
                "enum": [
                    "FISICO",
                    "BALISTICO",
                    "EXPLOSAO",
                    "QUIMICO",
                    "MENTAL"
                ],
                "description": "Corroído: o tipo do golpe que o aplicou."
            },
            "faces": {
                "type": "number",
                "description": "Condição de dano: as faces do dado de cada acúmulo."
            },
            "dt": {
                "type": "number",
                "description": "DT para sair dela."
            },
            "turnos": {
                "type": "number",
                "description": "Quantos fins de turno do agente faltam para ela sair sozinha."
            },
            "ateFimDaCena": {
                "type": "boolean",
                "description": "Sai sozinha no fim da cena."
            },
            "id": {
                "type": "string"
            }
        },
        "required": [
            "condicao",
            "id"
        ],
        "additionalProperties": false,
        "description": "Uma condição sofrida. Machucado e Sobrecarregado são contas, e não entram aqui."
    },
    "AgenteEfeitoDto": {
        "type": "object",
        "properties": {
            "turnos": {
                "type": "number",
                "description": "Quantos inícios de turno do agente faltam."
            },
            "id": {
                "type": "string"
            },
            "efeito": {
                "type": "string",
                "enum": [
                    "ABRIR_CABECAS",
                    "COURO_GROSSO",
                    "ESCUDO_HUMANO",
                    "ESTILO_LIVRE",
                    "GOLPE_ESMAGADOR",
                    "NA_BASE_DO_ODIO",
                    "RUPTURA",
                    "SACUDIR",
                    "VEM_PRA_CIMA",
                    "FORCA_BRUTA",
                    "COLADO",
                    "CONTRA_ATAQUE",
                    "EMENDAR",
                    "GOLPE_CERTEIRO",
                    "MUNICAO_EFICIENTE",
                    "PISTOLEIRO",
                    "RICOCHETE",
                    "TREINAMENTO_AVANCADO",
                    "VIGILIA",
                    "TANQUE",
                    "JOGO_DE_CORPO",
                    "MURALHA",
                    "NAO_VOU_CAIR",
                    "PELE_DE_FERRO",
                    "ANALISE_DE_CAMPO",
                    "CAMUFLAGEM_RAPIDA",
                    "DEDUCAO",
                    "ECLETICO",
                    "ENGENHOSIDADE",
                    "FISICA_APLICADA",
                    "INTERFERENCIA_CALCULADA",
                    "INVESTIGADOR_NATO",
                    "SEGUNDA_CHANCE",
                    "MODIFICACAO_IMPROVISADA",
                    "EXPLOSIVO_CASEIRO",
                    "PAIOL",
                    "REFORCO",
                    "SOBRECARREGAR",
                    "INSTINTO_ASSASSINO",
                    "GATUNO",
                    "PREDADOR_INVISIVEL",
                    "PRESSENTIMENTO",
                    "SOMBRA",
                    "MENTE_AFIADA",
                    "CLASSIFICACAO_DE_CAMPO",
                    "CONTROLE_DE_VARIAVEIS",
                    "ENCICLOPEDIA_VIVA",
                    "OLHO_CLINICO",
                    "COMPETENTE",
                    "ELOQUENCIA_PERSUASIVA",
                    "INCENTIVO",
                    "INSPIRADOR_NATO",
                    "MARCAR_ALVO",
                    "MOTIVACAO",
                    "PLANEJAMENTO_TATICO",
                    "SEMPRE_PREPARADO",
                    "SOCORRO_IMEDIATO",
                    "CURANDEIRO",
                    "AUTOPRESERVACAO",
                    "ESTANCAR",
                    "RESPOSTA_RAPIDA",
                    "TECNICO_DE_EMERGENCIA",
                    "TOM_CERTO",
                    "ACESSO_PRIVILEGIADO",
                    "CARTA_NA_MESA",
                    "INTERVENCAO",
                    "QUEBRAR_A_VONTADE",
                    "COMANDO",
                    "ANALISE_TATICA",
                    "EXTRAIR_POTENCIAL",
                    "FORMACAO_TATICA",
                    "RECUAR",
                    "MUSCULATURA_DE_IMPACTO",
                    "ARREMESSO_BRUTAL",
                    "CARAPACA_EXCESSIVA",
                    "DILACERAR",
                    "REGENERACAO",
                    "SALTO_BESTIAL",
                    "MEMORIA_PERFEITA",
                    "ANOMALIA",
                    "COLAPSO",
                    "DESCARGA_ELETRICA",
                    "PANE",
                    "ESTATICA",
                    "TRANSFUSAO",
                    "CONEXAO_BIZARRA",
                    "ENXERTO",
                    "EXOESQUELETO",
                    "FLUIDO_MEDICINAL",
                    "MUTAVEL",
                    "ADAPTAR_SE",
                    "ATAQUE_CALCULADO",
                    "ATAQUE_DUPLO",
                    "CARREGAR_FERIDO",
                    "COMBATER_COM_DUAS_ARMAS",
                    "DESENGAJAR",
                    "ESFORCO_EXTRA",
                    "EVASAO",
                    "FINTAR",
                    "GOLPE_CRITICO",
                    "GOLPE_DE_OPORTUNIDADE",
                    "GUARDA",
                    "INABALAVEL",
                    "LABIA",
                    "MAOS_RAPIDAS",
                    "MIRA_RELAMPAGO",
                    "MIMADO",
                    "PASSOS_FURTIVOS",
                    "PRIMEIROS_SOCORROS",
                    "QUEIMA_ROUPA",
                    "REDE_DE_CONEXOES",
                    "REPOSICIONAR",
                    "RESISTIR_A_DOR",
                    "SANGUE_FRIO",
                    "TOMAR_INICIATIVA",
                    "ULTIMO_ESFORCO",
                    "LIGEIRO",
                    "REFLEXO",
                    "MAOS_VELOZES",
                    "PESO_DO_CORPO",
                    "MAO_PESADA",
                    "QUEBRA_GUARDA",
                    "PONTO_FRACO",
                    "DOSE_CERTA",
                    "CALCULO_PERFEITO",
                    "INSISTENCIA",
                    "APARAR",
                    "MARCACAO_CERRADA",
                    "MAOS_FIRMES",
                    "CURATIVO_REFORCADO",
                    "NADA_SE_PERDE",
                    "OLHO_FIXO",
                    "TIRO_LIMPO",
                    "FOGO_DE_COBERTURA",
                    "SEXTO_SENTIDO",
                    "ANTECIPAR",
                    "VER_SEM_OLHOS",
                    "PALAVRA_CERTA",
                    "PRESENCA",
                    "BOA_IMPRESSAO",
                    "CASCA_GROSSA",
                    "DE_PE",
                    "ORGANISMO_TEIMOSO",
                    "MENTE_BLINDADA",
                    "FORCA_INTERIOR",
                    "VONTADE_DE_FERRO"
                ]
            },
            "autor": {
                "type": "object",
                "additionalProperties": true,
                "description": "Quem usou a habilidade, que pode ser um aliado."
            },
            "machucado": {
                "type": "boolean",
                "description": "Quem recebe está Machucado (Resistir à Dor)."
            },
            "furia": {
                "type": "object",
                "additionalProperties": true,
                "description": "Pontos de Fúria gastos na resistência; 4 de uma vez, na Defesa."
            },
            "tiposDano": {
                "type": "array",
                "items": {
                    "type": "string",
                    "enum": [
                        "FISICO",
                        "BALISTICO",
                        "EXPLOSAO",
                        "QUIMICO",
                        "MENTAL"
                    ]
                },
                "description": "Tipos de dano da proteção (Reforço) ou do ataque recebido (Fúria)."
            },
            "reacao": {
                "type": "string",
                "enum": [
                    "ESQUIVAR",
                    "BLOQUEAR",
                    "RESISTIR"
                ],
                "description": "Reação escolhida (Guarda)."
            },
            "rolado": {
                "type": "number",
                "description": "Resultado já rolado (Recuar!)."
            },
            "potencial": {
                "oneOf": [
                    {
                        "type": "object",
                        "additionalProperties": true
                    },
                    {
                        "type": "object",
                        "additionalProperties": true
                    }
                ]
            }
        },
        "required": [
            "id",
            "efeito",
            "autor"
        ],
        "additionalProperties": false,
        "description": "Um efeito em vigor. Sem `turnos`, ele dura até o fim da cena."
    },
    "AgenteItemAtivoDto": {
        "type": "object",
        "properties": {
            "item": {
                "type": "string",
                "enum": [
                    "ACESSORIO_DE_COMBATE",
                    "ARMA_LEVE",
                    "ARMA_MEDIANA",
                    "ARMA_GRANDE",
                    "ARMA_PESADA",
                    "GRANADA_DE_MAO",
                    "GRANADA_DE_FRAGMENTACAO",
                    "GRANADA_DE_IMPACTO",
                    "GRANADA_INCENDIARIA",
                    "MOLOTOV",
                    "GRANADA_DE_CONGELAMENTO",
                    "GRANADA_DE_FUMACA",
                    "SUCATA_DE_EXPLOSIVOS",
                    "PISTOLA",
                    "SUBMETRALHADORA",
                    "ESCOPETA",
                    "FUZIL_DE_ASSALTO",
                    "BALESTRA",
                    "RIFLE_DE_PRECISAO",
                    "METRALHADORA",
                    "MUNICAO_9MM",
                    "MUNICAO_10MM",
                    "CARTUCHOS_12GA",
                    "MUNICAO_5_56MM",
                    "MUNICAO_7_62MM",
                    "MUNICAO_12_7MM",
                    "VIROTES",
                    "CELULAS_DE_PLASMA",
                    "TANQUE_DE_PROPANO",
                    "GASOLINA",
                    "MISSIL",
                    "COLETE_LEVE",
                    "COLETE_TATICO",
                    "COLETE_DE_KEVLAR",
                    "ROUPA_ANTI_QUIMICO",
                    "ARMADURA_PESADA",
                    "ESCUDO_LEVE",
                    "ESCUDO_MEDIO",
                    "ESCUDO_PESADO",
                    "ESCUDO_BARREIRA_MOVEL",
                    "QUEBRA_ATOMOS",
                    "LANCA_CHAMAS",
                    "TORRETA",
                    "MOTOSSERRA",
                    "BAZUCA",
                    "POCHETE",
                    "MOCHILA_PEQUENA",
                    "MOCHILA_MEDIANA",
                    "MOCHILA_CARGUEIRA",
                    "REFEICAO",
                    "RACAO_ENERGETICA",
                    "REFEICAO_PROTEICA",
                    "REFEICAO_COMPLETA",
                    "ENERGETICO_SIMPLES",
                    "ENERGETICO_REFORCADO",
                    "ENERGETICO_CONCENTRADO",
                    "PILULA_DE_ADRENALINA",
                    "ADESIVO_DE_LIBERACAO_LENTA",
                    "CARGA_VITAL",
                    "CONFORTO_PESSOAL",
                    "TANQUE_DE_OXIGENIO",
                    "SINALIZADOR",
                    "ALGEMAS",
                    "CONTINGENCIA_VIVA",
                    "CORDA_COM_GANCHO",
                    "DISPOSITIVO_DE_DISTRACAO",
                    "EQUIPAMENTO_DE_DESCANSO",
                    "KIT_DE_REPARO",
                    "LOCKPICK",
                    "SENSOR_DE_MOVIMENTO",
                    "TRAVA_DE_PORTA",
                    "BANDOLEIRA",
                    "BINOCULOS",
                    "KIT_DE_TRANSMISSAO_DE_RADIO",
                    "LANTERNA",
                    "LANTERNA_TATICA",
                    "MASCARA_DE_RESPIRACAO",
                    "MEDIDOR_DE_CAMPO",
                    "OCULOS_DE_VISAO_NOTURNA",
                    "OCULOS_DE_VISAO_TERMICA",
                    "PONTO_DE_COMUNICACAO",
                    "RADIO_COMUNICADOR",
                    "ANCORA_MNEMONICA",
                    "FONES_DE_RUIDO_BRANCO",
                    "ESTOJO_DE_CONTENCAO",
                    "BANDAGEM",
                    "SPRAY_MEDICINAL",
                    "GEL_CICATRIZANTE",
                    "POMADA_MEDICA",
                    "KIT_MEDICO",
                    "REANIMADOR",
                    "MALHA_REGENERATIVA",
                    "UNIDADE_MEDICA_PORTATIL",
                    "ADRENALINA",
                    "AMPOLA_DE_ESTIMULO_NEUROLOGICO",
                    "ANALGESICO",
                    "ANESTESIA",
                    "CALMANTE",
                    "COMPRESSOR_DE_FERIDA",
                    "DESFIBRILADOR",
                    "ESTABILIZADOR_DE_LESAO",
                    "ESTERILIZANTE_MEDICINAL",
                    "ESTIMULANTE_POTENTE",
                    "INALADOR_MEDICINAL",
                    "KIT_DE_TRATAMENTO",
                    "MORFINA",
                    "SUPRESSOR_COGNITIVO",
                    "SOLUCAO_ENERGIZANTE"
                ]
            },
            "turnos": {
                "type": "number"
            },
            "dano": {
                "type": "number",
                "description": "Anestesia: o dano que espera o fim dela."
            },
            "lesaoId": {
                "type": "string",
                "description": "Analgésico: a lesão que ele suprime."
            },
            "id": {
                "type": "string"
            }
        },
        "required": [
            "item",
            "id"
        ],
        "additionalProperties": false,
        "description": "Um item tomado, com o efeito em vigor."
    },
    "AgenteUsoDto": {
        "type": "object",
        "properties": {
            "turno": {
                "type": "number"
            },
            "cena": {
                "type": "number"
            },
            "id": {
                "type": "string"
            }
        },
        "required": [
            "turno",
            "cena",
            "id"
        ],
        "additionalProperties": false,
        "description": "Quantas vezes algo já foi usado. O código é o da habilidade, do livro ou da ficha."
    },
    "AgenteGolpeDto": {
        "type": "object",
        "properties": {
            "itemId": {
                "type": "string"
            },
            "arremesso": {
                "type": "boolean",
                "description": "Escudo arremessado no lugar de golpear."
            },
            "habilidades": {
                "type": "array",
                "items": {
                    "type": "object",
                    "additionalProperties": true
                }
            },
            "id": {
                "type": "string"
            }
        },
        "required": [
            "habilidades",
            "id"
        ],
        "additionalProperties": false,
        "description": "Um golpe de um combo. Sem item, é o soco."
    },
    "AgenteComboDto": {
        "type": "object",
        "properties": {
            "nome": {
                "type": "string"
            },
            "golpes": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/AgenteGolpeDto"
                }
            },
            "id": {
                "type": "string"
            }
        },
        "required": [
            "nome",
            "golpes",
            "id"
        ],
        "additionalProperties": false,
        "description": "Uma sequência de golpes guardada para usar de novo."
    },
    "AgenteRolagemSalvaDto": {
        "type": "object",
        "properties": {
            "nome": {
                "type": "string"
            },
            "expressao": {
                "type": "string"
            },
            "id": {
                "type": "string"
            }
        },
        "required": [
            "nome",
            "expressao",
            "id"
        ],
        "additionalProperties": false,
        "description": "Uma rolagem guardada para repetir: o nome dela e a expressão."
    },
    "AgentePassoAtaqueDto": {
        "type": "object",
        "properties": {
            "tipo": {
                "type": "string"
            },
            "itemId": {
                "type": "string"
            },
            "arremesso": {
                "type": "boolean"
            },
            "habilidades": {
                "type": "array",
                "items": {
                    "type": "object",
                    "additionalProperties": true
                }
            },
            "daMesa": {
                "type": "array",
                "items": {
                    "type": "string"
                },
                "description": "Os códigos das da mesa e da Personalidade, que não são do livro."
            },
            "dados": {
                "type": "number",
                "description": "Dados a mais ou a menos no teste."
            },
            "id": {
                "type": "string"
            }
        },
        "required": [
            "tipo",
            "habilidades",
            "id"
        ],
        "additionalProperties": false,
        "description": "Um ataque dentro de uma combinação. Sem item, é o soco."
    },
    "AgentePassoTesteDto": {
        "type": "object",
        "properties": {
            "tipo": {
                "type": "string"
            },
            "atributo": {
                "type": "string",
                "enum": [
                    "DESTREZA",
                    "INTELECTO",
                    "FORCA",
                    "MEDICINA",
                    "LUTA",
                    "SENTIDOS",
                    "PONTARIA",
                    "SOCIAL",
                    "VIGOR",
                    "VONTADE"
                ]
            },
            "nome": {
                "type": "string"
            },
            "dt": {
                "type": "number"
            },
            "dados": {
                "type": "number"
            },
            "bonus": {
                "type": "number"
            },
            "habilidades": {
                "type": "array",
                "items": {
                    "type": "object",
                    "additionalProperties": true
                }
            },
            "daMesa": {
                "type": "array",
                "items": {
                    "type": "string"
                }
            },
            "id": {
                "type": "string"
            }
        },
        "required": [
            "tipo",
            "atributo",
            "id"
        ],
        "additionalProperties": false
    },
    "AgentePassoRolagemDto": {
        "type": "object",
        "properties": {
            "tipo": {
                "type": "string"
            },
            "expressao": {
                "type": "string"
            },
            "nome": {
                "type": "string"
            },
            "habilidades": {
                "type": "array",
                "items": {
                    "type": "object",
                    "additionalProperties": true
                }
            },
            "daMesa": {
                "type": "array",
                "items": {
                    "type": "string"
                }
            },
            "id": {
                "type": "string"
            }
        },
        "required": [
            "tipo",
            "expressao",
            "id"
        ],
        "additionalProperties": false
    },
    "AgentePassoHabilidadeDto": {
        "type": "object",
        "properties": {
            "tipo": {
                "type": "string"
            },
            "codigo": {
                "type": "string",
                "description": "O do livro, o da ficha ou o da Personalidade."
            },
            "id": {
                "type": "string"
            }
        },
        "required": [
            "tipo",
            "codigo",
            "id"
        ],
        "additionalProperties": false,
        "description": "Uma habilidade usada sozinha, só pelo custo e pelo efeito dela."
    },
    "AgenteCombinacaoDto": {
        "type": "object",
        "properties": {
            "nome": {
                "type": "string"
            },
            "passos": {
                "type": "array",
                "items": {
                    "oneOf": [
                        {
                            "$ref": "#/components/schemas/AgentePassoAtaqueDto"
                        },
                        {
                            "$ref": "#/components/schemas/AgentePassoTesteDto"
                        },
                        {
                            "$ref": "#/components/schemas/AgentePassoRolagemDto"
                        },
                        {
                            "$ref": "#/components/schemas/AgentePassoHabilidadeDto"
                        }
                    ]
                }
            },
            "id": {
                "type": "string"
            }
        },
        "required": [
            "nome",
            "passos",
            "id"
        ],
        "additionalProperties": false,
        "description": "O que o agente faz sempre, na ordem."
    },
    "AgenteEscolhasDto": {
        "type": "object",
        "properties": {
            "formacao": {
                "$ref": "#/components/schemas/AgenteFormacaoDto"
            },
            "nivel": {
                "type": "number"
            },
            "atributos": {
                "type": "object",
                "additionalProperties": true,
                "description": "Pontos do agente, sem lesões nem ajustes."
            },
            "pontosHerdados": {
                "type": "object",
                "additionalProperties": true
            },
            "maestria": {
                "type": "string",
                "enum": [
                    "LIGEIRO",
                    "REFLEXO",
                    "MAOS_VELOZES",
                    "PESO_DO_CORPO",
                    "MAO_PESADA",
                    "QUEBRA_GUARDA",
                    "PONTO_FRACO",
                    "DOSE_CERTA",
                    "CALCULO_PERFEITO",
                    "INSISTENCIA",
                    "APARAR",
                    "MARCACAO_CERRADA",
                    "MAOS_FIRMES",
                    "CURATIVO_REFORCADO",
                    "NADA_SE_PERDE",
                    "OLHO_FIXO",
                    "TIRO_LIMPO",
                    "FOGO_DE_COBERTURA",
                    "SEXTO_SENTIDO",
                    "ANTECIPAR",
                    "VER_SEM_OLHOS",
                    "PALAVRA_CERTA",
                    "PRESENCA",
                    "BOA_IMPRESSAO",
                    "CASCA_GROSSA",
                    "DE_PE",
                    "ORGANISMO_TEIMOSO",
                    "MENTE_BLINDADA",
                    "FORCA_INTERIOR",
                    "VONTADE_DE_FERRO"
                ]
            },
            "condicaoMaestria": {
                "type": "string",
                "enum": [
                    "SANGRAMENTO",
                    "EM_CHAMAS",
                    "ENVENENADO",
                    "CORROIDO",
                    "ATORDOADO",
                    "ELETRIFICADO",
                    "ENRIJECIDO",
                    "IMOBILIZADO",
                    "VULNERAVEL",
                    "EXPOSTO",
                    "FLANQUEANDO",
                    "FRAGIL",
                    "ABALADO",
                    "AGARRADO",
                    "BREU",
                    "CAIDO",
                    "CANSADO",
                    "ENLOUQUECIDO",
                    "ESCURIDAO",
                    "CEGO",
                    "FURTIVO",
                    "HESITANTE",
                    "INCONSCIENTE",
                    "LENTO",
                    "SOBRECARREGADO",
                    "SURDO",
                    "MACHUCADO",
                    "MORRENDO"
                ],
                "description": "A condição a que o Organismo Teimoso deixa imune."
            },
            "personalidade": {
                "$ref": "#/components/schemas/AgentePersonalidadeDto"
            },
            "origem": {
                "$ref": "#/components/schemas/AgenteOrigemDto"
            },
            "habilidades": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/AgenteHabilidadeDto"
                }
            },
            "mutacoes": {
                "type": "array",
                "items": {
                    "oneOf": [
                        {
                            "type": "object",
                            "additionalProperties": true
                        },
                        {
                            "type": "object",
                            "additionalProperties": true
                        }
                    ]
                }
            },
            "itens": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/AgenteItemDto"
                }
            },
            "fragmentos": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/AgenteFragmentoDto"
                }
            },
            "amplificadores": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/AgenteAmplificadorDto"
                }
            },
            "combos": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/AgenteComboDto"
                }
            },
            "rolagensSalvas": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/AgenteRolagemSalvaDto"
                },
                "description": "As combinações salvas. A ficha guardada antes delas não tem o campo."
            },
            "combinacoes": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/AgenteCombinacaoDto"
                },
                "description": "As combinações com passos. `combos` e `rolagensSalvas` são o jeito de antes: continuam sendo\nlidos, e passam para cá na primeira mudança."
            }
        },
        "required": [
            "formacao",
            "nivel",
            "atributos",
            "pontosHerdados",
            "maestria",
            "condicaoMaestria",
            "personalidade",
            "origem",
            "habilidades",
            "mutacoes",
            "itens",
            "fragmentos",
            "amplificadores",
            "combos"
        ],
        "additionalProperties": false,
        "description": "O que o jogador decidiu."
    },
    "AgenteEstadoDto": {
        "type": "object",
        "properties": {
            "vidaAtual": {
                "type": "number"
            },
            "energiaAtual": {
                "type": "number"
            },
            "gastoTurno": {
                "type": "number",
                "description": "Energia já gasta no turno, contra o limite de gasto."
            },
            "emTurno": {
                "type": "boolean",
                "description": "O turno do agente está em andamento."
            },
            "acaoPadraoPerdida": {
                "type": "string",
                "enum": [
                    "PROXIMO",
                    "AGORA"
                ],
                "description": "Insolação: a ação padrão do próximo turno, ou a deste, está perdida."
            },
            "furia": {
                "type": "number",
                "description": "Pontos de Fúria (Musculatura de Impacto)."
            },
            "vidaExtra": {
                "type": "number",
                "description": "Carapaça Excessiva: sai antes da Vida e some no fim da cena."
            },
            "dadosGuardados": {
                "type": "array",
                "items": {
                    "type": "object",
                    "additionalProperties": true
                },
                "description": "Memória Perfeita: os D20 guardados."
            },
            "usos": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/AgenteUsoDto"
                }
            },
            "energeticosDia": {
                "type": "number",
                "description": "Energéticos usados desde o último descanso longo."
            },
            "dinheiro": {
                "type": "number"
            },
            "divida": {
                "type": "number"
            },
            "prestigio": {
                "type": "number"
            },
            "patente": {
                "type": "string",
                "enum": [
                    "AGENTE",
                    "OPERADOR",
                    "EXPERIENTE",
                    "VETERANO",
                    "FORCA_TAREFA",
                    "FORCA_TAREFA_ESPECIAL",
                    "OPERACOES_ESPECIAIS",
                    "LIDER_OPERACIONAL"
                ],
                "description": "A patente que o agente tem hoje, que não cai na hora em que o Prestígio cai."
            },
            "segundaChanceUsada": {
                "type": "boolean"
            },
            "condicoes": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/AgenteCondicaoDto"
                }
            },
            "acordado": {
                "type": "boolean",
                "description": "Em Morrendo, depois de um crítico no teste."
            },
            "dtMorrendo": {
                "type": "number",
                "description": "DT do próximo teste de Morrendo. Fica até o fim da cena; `null` quando não houve queda."
            },
            "lesoes": {
                "type": "array",
                "items": {
                    "type": "object",
                    "additionalProperties": true
                }
            },
            "marcasSanidade": {
                "type": "array",
                "items": {
                    "type": "object",
                    "additionalProperties": true
                }
            },
            "fobiaPresente": {
                "type": "boolean"
            },
            "habitoPendente": {
                "type": "boolean"
            },
            "penalidadesEnergia": {
                "type": "array",
                "items": {
                    "type": "object",
                    "additionalProperties": true
                }
            },
            "emAnomaliaBiologica": {
                "type": "boolean"
            },
            "sustentoMentalAtivo": {
                "type": "boolean"
            },
            "rejeicaoBiologica": {
                "type": "boolean",
                "description": "Arrancou um fragmento da carne: até o fim do dia, não impõe outro nela."
            },
            "machucadoRemovido": {
                "type": "boolean"
            },
            "amaldicoado": {
                "type": "boolean"
            },
            "posCargaVital": {
                "type": "boolean"
            },
            "cargaVitalNestaCena": {
                "type": "boolean",
                "description": "A Carga Vital acabou nesta cena: o cansaço dela vai até o fim da próxima."
            },
            "efeitos": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/AgenteEfeitoDto"
                }
            },
            "itensAtivos": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/AgenteItemAtivoDto"
                }
            },
            "legados": {
                "type": "array",
                "items": {
                    "type": "object",
                    "additionalProperties": true
                }
            }
        },
        "required": [
            "vidaAtual",
            "energiaAtual",
            "gastoTurno",
            "emTurno",
            "acaoPadraoPerdida",
            "furia",
            "vidaExtra",
            "dadosGuardados",
            "usos",
            "energeticosDia",
            "dinheiro",
            "divida",
            "prestigio",
            "patente",
            "segundaChanceUsada",
            "condicoes",
            "acordado",
            "dtMorrendo",
            "lesoes",
            "marcasSanidade",
            "fobiaPresente",
            "habitoPendente",
            "penalidadesEnergia",
            "emAnomaliaBiologica",
            "sustentoMentalAtivo",
            "rejeicaoBiologica",
            "machucadoRemovido",
            "amaldicoado",
            "posCargaVital",
            "cargaVitalNestaCena",
            "efeitos",
            "itensAtivos",
            "legados"
        ],
        "additionalProperties": false,
        "description": "O que muda no jogo."
    },
    "AgenteAjusteDto": {
        "type": "object",
        "properties": {
            "motivo": {
                "type": "string"
            },
            "autorId": {
                "type": "number",
                "description": "Postos pela API, com quem pediu e a hora em que ela recebeu."
            },
            "autorNome": {
                "type": "string"
            },
            "data": {
                "type": "string"
            },
            "id": {
                "type": "string"
            },
            "diferenca": {
                "type": "number"
            },
            "numero": {
                "type": "string",
                "enum": [
                    "VIDA_MAXIMA",
                    "VIDA_POR_NIVEL",
                    "ENERGIA_MAXIMA",
                    "LIMITE_GASTO",
                    "UNIDADE_ENERGIA",
                    "DEFESA",
                    "ESQUIVAR",
                    "BLOQUEAR",
                    "RESISTIR",
                    "RESISTENCIA_DANO",
                    "DT_PERSONAGEM",
                    "DESLOCAMENTO",
                    "INVENTARIO",
                    "DADOS_INICIATIVA",
                    "VALOR_INICIATIVA",
                    "LIMITE_AMPLIFICADORES",
                    "LIMITE_TRAUMAS",
                    "ATRIBUTO",
                    "DADOS_TESTE",
                    "VALOR_TESTE",
                    "DT_ATRIBUTO",
                    "RESISTENCIA_TIPO"
                ]
            },
            "atributo": {
                "type": "string",
                "enum": [
                    "DESTREZA",
                    "INTELECTO",
                    "FORCA",
                    "MEDICINA",
                    "LUTA",
                    "SENTIDOS",
                    "PONTARIA",
                    "SOCIAL",
                    "VIGOR",
                    "VONTADE"
                ],
                "description": "Obrigatório em `ATRIBUTO`, `DADOS_TESTE`, `VALOR_TESTE` e `DT_ATRIBUTO`."
            },
            "tipoDano": {
                "type": "string",
                "enum": [
                    "FISICO",
                    "BALISTICO",
                    "EXPLOSAO",
                    "QUIMICO",
                    "MENTAL"
                ],
                "description": "Obrigatório em `RESISTENCIA_TIPO`."
            }
        },
        "required": [
            "id",
            "diferenca",
            "numero"
        ],
        "additionalProperties": false,
        "description": "Um ajuste na mão. O código é o do número: há no máximo um por número."
    },
    "AgenteTextosDto": {
        "type": "object",
        "properties": {
            "aparencia": {
                "type": "string"
            },
            "historia": {
                "type": "string"
            },
            "anotacoes": {
                "type": "string"
            }
        },
        "required": [
            "aparencia",
            "historia",
            "anotacoes"
        ],
        "additionalProperties": false,
        "description": "`historia` e `anotacoes` são só do dono e do mestre."
    },
    "AgenteFichaDto": {
        "type": "object",
        "properties": {
            "formato": {
                "type": "number",
                "description": "O formato em que ela foi guardada. O motor da ficha a leva até o de hoje."
            },
            "nome": {
                "type": "string"
            },
            "cor": {
                "type": "string"
            },
            "escolhas": {
                "$ref": "#/components/schemas/AgenteEscolhasDto"
            },
            "estado": {
                "$ref": "#/components/schemas/AgenteEstadoDto"
            },
            "ajustes": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/AgenteAjusteDto"
                }
            },
            "textos": {
                "$ref": "#/components/schemas/AgenteTextosDto"
            },
            "paraResolver": {
                "type": "array",
                "items": {
                    "type": "object",
                    "additionalProperties": true
                },
                "description": "O que saiu do jogo sem substituto. Não entra em conta nenhuma."
            }
        },
        "required": [
            "formato",
            "nome",
            "cor",
            "escolhas",
            "estado",
            "ajustes",
            "textos",
            "paraResolver"
        ],
        "additionalProperties": false,
        "description": "A ficha 5.0.0 inteira. Guarda escolhas, estado e ajustes, nunca um total: os números saem de\n`montarAgente` e `calcularAgente` a cada leitura."
    },
    "MudancaDefinirDto": {
        "type": "object",
        "properties": {
            "tipo": {
                "type": "string"
            },
            "parte": {
                "type": "string"
            },
            "valor": {
                "type": "object",
                "additionalProperties": true
            }
        },
        "required": [
            "tipo",
            "parte",
            "valor"
        ],
        "additionalProperties": false,
        "description": "Troca o valor de uma parte única."
    },
    "MudancaSomarDto": {
        "type": "object",
        "properties": {
            "tipo": {
                "type": "string"
            },
            "parte": {
                "type": "string"
            },
            "id": {
                "type": "string",
                "description": "Numa lista, o elemento e o campo dele."
            },
            "campo": {
                "type": "string"
            },
            "diferenca": {
                "type": "number"
            }
        },
        "required": [
            "tipo",
            "parte",
            "diferenca"
        ],
        "additionalProperties": false,
        "description": "Soma uma diferença: \"tirou 12\", e não \"ficou 40\"."
    },
    "MudancaPorDto": {
        "type": "object",
        "properties": {
            "tipo": {
                "type": "string"
            },
            "parte": {
                "type": "string"
            },
            "elemento": {
                "$ref": "#/components/schemas/ComCodigoDto"
            }
        },
        "required": [
            "tipo",
            "parte",
            "elemento"
        ],
        "additionalProperties": false,
        "description": "Põe um elemento no fim da lista, ou no lugar do que tem o mesmo código."
    },
    "MudancaAlterarDto": {
        "type": "object",
        "properties": {
            "tipo": {
                "type": "string"
            },
            "parte": {
                "type": "string"
            },
            "id": {
                "type": "string"
            },
            "campos": {
                "type": "object",
                "additionalProperties": true
            }
        },
        "required": [
            "tipo",
            "parte",
            "id",
            "campos"
        ],
        "additionalProperties": false,
        "description": "Troca campos de um elemento. `null` apaga o campo."
    },
    "MudancaTirarDto": {
        "type": "object",
        "properties": {
            "tipo": {
                "type": "string"
            },
            "parte": {
                "type": "string"
            },
            "id": {
                "type": "string"
            }
        },
        "required": [
            "tipo",
            "parte",
            "id"
        ],
        "additionalProperties": false
    },
    "MudancaOrdenarDto": {
        "type": "object",
        "properties": {
            "tipo": {
                "type": "string"
            },
            "parte": {
                "type": "string"
            },
            "ids": {
                "type": "array",
                "items": {
                    "type": "string"
                }
            }
        },
        "required": [
            "tipo",
            "parte",
            "ids"
        ],
        "additionalProperties": false,
        "description": "Nova ordem da lista. Quem não está em `ids` fica no fim."
    },
    "MudancasAssinarDto": {
        "type": "object",
        "properties": {
            "mudancas": {
                "type": "array",
                "items": {
                    "oneOf": [
                        {
                            "$ref": "#/components/schemas/MudancaDefinirDto"
                        },
                        {
                            "$ref": "#/components/schemas/MudancaSomarDto"
                        },
                        {
                            "$ref": "#/components/schemas/MudancaPorDto"
                        },
                        {
                            "$ref": "#/components/schemas/MudancaAlterarDto"
                        },
                        {
                            "$ref": "#/components/schemas/MudancaTirarDto"
                        },
                        {
                            "$ref": "#/components/schemas/MudancaOrdenarDto"
                        }
                    ]
                }
            },
            "autorId": {
                "type": "number"
            },
            "autorNome": {
                "type": "string"
            },
            "data": {
                "type": "string"
            }
        },
        "required": [
            "mudancas",
            "autorId",
            "autorNome",
            "data"
        ],
        "additionalProperties": false,
        "description": "Entrada de `assinarMudancas`."
    },
    "FichaAgenteCriarDto": {
        "type": "object",
        "properties": {
            "ficha": {
                "$ref": "#/components/schemas/AgenteFichaDto"
            }
        },
        "required": [
            "ficha"
        ],
        "additionalProperties": false
    },
    "FichaAgenteAssinarDto": {
        "type": "object",
        "properties": {
            "ficha": {
                "$ref": "#/components/schemas/AgenteFichaDto"
            },
            "autorId": {
                "type": "number"
            },
            "autorNome": {
                "type": "string"
            },
            "data": {
                "type": "string"
            }
        },
        "required": [
            "ficha",
            "autorId",
            "autorNome",
            "data"
        ],
        "additionalProperties": false,
        "description": "Entrada de `assinarFichaAgente`: a ficha nova e quem a está criando."
    },
    "FichaCopiaOrigemDto": {
        "type": "object",
        "properties": {
            "fichaId": {
                "type": "number"
            },
            "data": {
                "type": "string"
            }
        },
        "required": [
            "fichaId",
            "data"
        ],
        "additionalProperties": false,
        "description": "De qual ficha da 4.1.4 uma cópia veio, e quando (m14-02)."
    },
    "FichaAgenteRecuperadaDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "usuarioId": {
                "type": "number"
            },
            "campanhaId": {
                "type": "number"
            },
            "imagemUrl": {
                "type": "string"
            },
            "podeEditar": {
                "type": "boolean"
            },
            "revisao": {
                "type": "number"
            },
            "copiaDe": {
                "$ref": "#/components/schemas/FichaCopiaOrigemDto",
                "description": "Só numa ficha trazida da 4.1.4."
            },
            "resumo": {
                "type": "object",
                "additionalProperties": true
            },
            "ficha": {
                "$ref": "#/components/schemas/AgenteFichaDto"
            }
        },
        "required": [
            "id",
            "usuarioId",
            "campanhaId",
            "imagemUrl",
            "podeEditar",
            "revisao",
            "copiaDe",
            "resumo",
            "ficha"
        ],
        "additionalProperties": false
    },
    "FichaAgenteCopiaCriarDto": {
        "type": "object",
        "properties": {
            "fichaId": {
                "type": "number"
            }
        },
        "required": [
            "fichaId"
        ],
        "additionalProperties": false,
        "description": "A ficha da 4.1.4 a trazer."
    },
    "FichaAgenteOriginalResumoDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "nome": {
                "type": "string"
            },
            "cor": {
                "type": "string"
            },
            "imagemUrl": {
                "type": "string"
            },
            "campanhaNome": {
                "type": "string"
            },
            "nivel": {
                "type": "number"
            },
            "formacao": {
                "$ref": "#/components/schemas/AgenteFormacaoDto",
                "description": "Com os nomes novos. `null` no Civil, que não vem."
            },
            "copia": {
                "type": "object",
                "additionalProperties": true
            }
        },
        "required": [
            "id",
            "nome",
            "cor",
            "imagemUrl",
            "campanhaNome",
            "nivel",
            "formacao",
            "copia"
        ],
        "additionalProperties": false,
        "description": "Uma ficha da 4.1.4 que dá para trazer, com a cópia dela, se já houver uma."
    },
    "FichaAgenteAlterarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "codigo": {
                "type": "string",
                "description": "Criado na tela: o mesmo envio repetido vale uma vez."
            },
            "revisao": {
                "type": "number"
            },
            "mudancas": {
                "type": "array",
                "items": {
                    "oneOf": [
                        {
                            "$ref": "#/components/schemas/MudancaDefinirDto"
                        },
                        {
                            "$ref": "#/components/schemas/MudancaSomarDto"
                        },
                        {
                            "$ref": "#/components/schemas/MudancaPorDto"
                        },
                        {
                            "$ref": "#/components/schemas/MudancaAlterarDto"
                        },
                        {
                            "$ref": "#/components/schemas/MudancaTirarDto"
                        },
                        {
                            "$ref": "#/components/schemas/MudancaOrdenarDto"
                        }
                    ]
                }
            }
        },
        "required": [
            "id",
            "codigo",
            "revisao",
            "mudancas"
        ],
        "additionalProperties": false,
        "description": "Uma gravação pedida: as mudanças e a revisão que a tela tinha."
    },
    "FichaAgenteRevisaoDto": {
        "type": "object",
        "properties": {
            "revisao": {
                "type": "number"
            },
            "revisaoBase": {
                "type": "number",
                "description": "A revisão que a tela de quem mudou tinha."
            },
            "codigo": {
                "type": "string"
            },
            "autorId": {
                "type": "number"
            },
            "autorNome": {
                "type": "string"
            },
            "data": {
                "type": "string"
            },
            "mudancas": {
                "type": "array",
                "items": {
                    "oneOf": [
                        {
                            "$ref": "#/components/schemas/MudancaDefinirDto"
                        },
                        {
                            "$ref": "#/components/schemas/MudancaSomarDto"
                        },
                        {
                            "$ref": "#/components/schemas/MudancaPorDto"
                        },
                        {
                            "$ref": "#/components/schemas/MudancaAlterarDto"
                        },
                        {
                            "$ref": "#/components/schemas/MudancaTirarDto"
                        },
                        {
                            "$ref": "#/components/schemas/MudancaOrdenarDto"
                        }
                    ]
                }
            },
            "revisaoRestaurada": {
                "type": "number",
                "description": "A revisão a que a ficha voltou, quando a gravação foi uma volta."
            }
        },
        "required": [
            "revisao",
            "revisaoBase",
            "codigo",
            "autorId",
            "autorNome",
            "data",
            "mudancas"
        ],
        "additionalProperties": false,
        "description": "Uma gravação feita."
    },
    "FichaAgenteRevisoesDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "revisao": {
                "type": "number",
                "description": "A revisão da ficha depois de tudo que está em `revisoes`."
            },
            "resumo": {
                "type": "object",
                "additionalProperties": true,
                "description": "Os números da API nessa revisão, para a tela conferir os seus."
            },
            "revisoes": {
                "type": "array",
                "items": {
                    "$ref": "#/components/schemas/FichaAgenteRevisaoDto"
                },
                "description": "`null` quando faltam revisões demais: a tela abre a ficha de novo."
            }
        },
        "required": [
            "id",
            "revisao",
            "resumo",
            "revisoes"
        ],
        "additionalProperties": false,
        "description": "O que mudou desde a revisão de quem pediu."
    },
    "FichaAgenteRevisoesListarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "depoisDe": {
                "type": "number"
            }
        },
        "required": [
            "id",
            "depoisDe"
        ],
        "additionalProperties": false
    },
    "FichaAgenteHistoricoListarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "antesDe": {
                "type": "number",
                "description": "Só as revisões anteriores a esta; ausente, das mais novas."
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false
    },
    "FichaAgenteRestaurarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "codigo": {
                "type": "string"
            },
            "revisao": {
                "type": "number",
                "description": "O ponto a que a ficha volta."
            }
        },
        "required": [
            "id",
            "codigo",
            "revisao"
        ],
        "additionalProperties": false
    },
    "DescansarDto": {
        "type": "object",
        "properties": {
            "ficha": {
                "type": "object",
                "additionalProperties": true
            },
            "descanso": {
                "type": "object",
                "additionalProperties": true
            },
            "separar": {
                "type": "array",
                "items": {
                    "type": "string"
                },
                "description": "Itens Forjados em par que voltam a ser um só. Vale no descanso longo."
            }
        },
        "required": [
            "ficha",
            "descanso"
        ],
        "additionalProperties": false,
        "description": "Entrada de `descansar`."
    },
    "FichaAgenteTurnoPassarDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            },
            "momento": {
                "type": "string",
                "enum": [
                    "COMECO",
                    "FIM"
                ]
            },
            "codigo": {
                "type": "string",
                "description": "Um por turno do combate: voltar e avançar de novo não conta o tempo duas vezes."
            }
        },
        "required": [
            "id",
            "momento",
            "codigo"
        ],
        "additionalProperties": false,
        "description": "O começo ou o fim do turno de um agente, pedido pelo combate (m15-05)."
    },
    "FichaAgenteTurnoLimparDto": {
        "type": "object",
        "properties": {
            "id": {
                "type": "number"
            }
        },
        "required": [
            "id"
        ],
        "additionalProperties": false,
        "description": "O agente que sai do turno quando o combate começa ou acaba."
    },
    "TurnoPassarDto": {
        "type": "object",
        "properties": {
            "ficha": {
                "type": "object",
                "additionalProperties": true
            },
            "criarCodigo": {
                "type": "object",
                "additionalProperties": true,
                "description": "Cria o código de uma condição nova."
            }
        },
        "required": [
            "ficha",
            "criarCodigo"
        ],
        "additionalProperties": false,
        "description": "Entrada de tudo que passa o tempo na ficha."
    },
    "UsoCobrarDto": {
        "type": "object",
        "properties": {
            "codigo": {
                "type": "string",
                "description": "O código dela no livro ou, na inventada na mesa, o da ficha."
            },
            "custo": {
                "type": "number"
            },
            "foraDoLimite": {
                "type": "boolean",
                "description": "Personalidade: gasta Energia e não conta no limite do turno."
            }
        },
        "required": [
            "codigo",
            "custo"
        ],
        "additionalProperties": false,
        "description": "Uma habilidade que sai agora."
    }
} as const;

export const operacoesContratosPublicos = {
    "AutenticacaoController_criarUsuario": {
        "controller": "AutenticacaoController",
        "metodo": "post",
        "caminho": "/autenticacao/registro",
        "tag": "Autenticação",
        "publica": true,
        "requestSchema": "UsuarioCriarDto",
        "responseSchema": "UsuarioCriadoDto"
    },
    "AutenticacaoController_autenticarUsuario": {
        "controller": "AutenticacaoController",
        "metodo": "post",
        "caminho": "/autenticacao/login",
        "tag": "Autenticação",
        "publica": true,
        "requestSchema": "UsuarioAutenticarDto",
        "responseSchema": "UsuarioAutenticadoDto"
    },
    "AutenticacaoController_criarPassagem": {
        "controller": "AutenticacaoController",
        "metodo": "post",
        "caminho": "/autenticacao/passagem",
        "tag": "Autenticação",
        "publica": false,
        "responseSchema": "UsuarioPassagemCriadaDto"
    },
    "AutenticacaoController_trocarPassagem": {
        "controller": "AutenticacaoController",
        "metodo": "post",
        "caminho": "/autenticacao/passagem/trocar",
        "tag": "Autenticação",
        "publica": true,
        "requestSchema": "UsuarioPassagemTrocarDto",
        "responseSchema": "UsuarioAutenticadoDto"
    },
    "CampanhaController_criar": {
        "controller": "CampanhaController",
        "metodo": "post",
        "caminho": "/campanha",
        "tag": "Campanhas",
        "publica": false,
        "requestSchema": "CampanhaCriarDto",
        "responseSchema": "CampanhaCriadaDto"
    },
    "CampanhaController_listar": {
        "controller": "CampanhaController",
        "metodo": "get",
        "caminho": "/campanha",
        "tag": "Campanhas",
        "publica": false,
        "responseSchema": "CampanhaResumoDto[]"
    },
    "CampanhaController_entrar": {
        "controller": "CampanhaController",
        "metodo": "post",
        "caminho": "/campanha/entrar",
        "tag": "Campanhas",
        "publica": false,
        "requestSchema": "CampanhaEntrarDto",
        "responseSchema": "CampanhaEntradaDto"
    },
    "CampanhaController_recuperar": {
        "controller": "CampanhaController",
        "metodo": "get",
        "caminho": "/campanha/:id",
        "tag": "Campanhas",
        "publica": false,
        "responseSchema": "CampanhaRecuperadaDto"
    },
    "CampanhaController_listarMembros": {
        "controller": "CampanhaController",
        "metodo": "get",
        "caminho": "/campanha/:id/membros",
        "tag": "Campanhas",
        "publica": false,
        "responseSchema": "CampanhaMembroResumoDto[]"
    },
    "CampanhaController_regenerarConvite": {
        "controller": "CampanhaController",
        "metodo": "post",
        "caminho": "/campanha/:id/convite/regenerar",
        "tag": "Campanhas",
        "publica": false,
        "responseSchema": "CampanhaConviteRegeneradoDto"
    },
    "CampanhaController_regenerarConviteEspectador": {
        "controller": "CampanhaController",
        "metodo": "post",
        "caminho": "/campanha/:id/convite-espectador/regenerar",
        "tag": "Campanhas",
        "publica": false,
        "responseSchema": "CampanhaConviteEspectadorRegeneradoDto"
    },
    "CampanhaController_alterarPapelMembro": {
        "controller": "CampanhaController",
        "metodo": "patch",
        "caminho": "/campanha/:id/membro/:usuarioId/papel",
        "tag": "Campanhas",
        "publica": false,
        "requestSchema": "CampanhaMembroPapelAlterarDto",
        "responseSchema": "CampanhaMembroPapelAlteradoDto"
    },
    "CampanhaController_removerMembro": {
        "controller": "CampanhaController",
        "metodo": "delete",
        "caminho": "/campanha/:id/membro/:usuarioId",
        "tag": "Campanhas",
        "publica": false,
        "responseSchema": "CampanhaMembroRemovidoDto"
    },
    "CampanhaController_transferirMestre": {
        "controller": "CampanhaController",
        "metodo": "post",
        "caminho": "/campanha/:id/mestre/transferir",
        "tag": "Campanhas",
        "publica": false,
        "requestSchema": "CampanhaMestreTransferirDto",
        "responseSchema": "CampanhaMestreTransferidoDto"
    },
    "CampanhaController_alterar": {
        "controller": "CampanhaController",
        "metodo": "put",
        "caminho": "/campanha/:id",
        "tag": "Campanhas",
        "publica": false,
        "requestSchema": "CampanhaAlterarDto",
        "responseSchema": "CampanhaAlteradaDto"
    },
    "CampanhaController_alterarEstado": {
        "controller": "CampanhaController",
        "metodo": "put",
        "caminho": "/campanha/:id/estado",
        "tag": "Campanhas",
        "publica": false,
        "requestSchema": "CampanhaEstadoAlterarDto",
        "responseSchema": "CampanhaEstadoAlteradaDto"
    },
    "CampanhaController_excluir": {
        "controller": "CampanhaController",
        "metodo": "delete",
        "caminho": "/campanha/:id",
        "tag": "Campanhas",
        "publica": false,
        "responseSchema": "null"
    },
    "CampanhaController_listarInventario": {
        "controller": "CampanhaController",
        "metodo": "get",
        "caminho": "/campanha/:id/inventario",
        "tag": "Campanhas",
        "publica": false,
        "responseSchema": "CampanhaInventarioDto"
    },
    "CampanhaController_adicionarItemInventario": {
        "controller": "CampanhaController",
        "metodo": "post",
        "caminho": "/campanha/:id/inventario/item",
        "tag": "Campanhas",
        "publica": false,
        "requestSchema": "CampanhaInventarioItemAdicionarDto",
        "responseSchema": "CampanhaInventarioDto"
    },
    "CampanhaController_alterarItemInventario": {
        "controller": "CampanhaController",
        "metodo": "patch",
        "caminho": "/campanha/:id/inventario/item/:itemId",
        "tag": "Campanhas",
        "publica": false,
        "requestSchema": "CampanhaInventarioItemAlterarDto",
        "responseSchema": "CampanhaInventarioDto"
    },
    "CampanhaController_removerItemInventario": {
        "controller": "CampanhaController",
        "metodo": "delete",
        "caminho": "/campanha/:id/inventario/item/:itemId",
        "tag": "Campanhas",
        "publica": false,
        "responseSchema": "CampanhaInventarioDto"
    },
    "CampanhaController_ajustarQuantidadeItemInventario": {
        "controller": "CampanhaController",
        "metodo": "patch",
        "caminho": "/campanha/:id/inventario/item/:itemId/quantidade",
        "tag": "Campanhas",
        "publica": false,
        "requestSchema": "CampanhaInventarioItemQuantidadeAjustarDto",
        "responseSchema": "CampanhaInventarioDto"
    },
    "CampanhaProjecaoController_recuperarPainelEspectador": {
        "controller": "CampanhaProjecaoController",
        "metodo": "get",
        "caminho": "/campanha/:id/painel-espectador",
        "tag": "Campanhas",
        "publica": false,
        "responseSchema": "CampanhaPainelEspectadorDto"
    },
    "CampanhaProjecaoController_recuperarCenaAtivaPainelEspectador": {
        "controller": "CampanhaProjecaoController",
        "metodo": "get",
        "caminho": "/campanha/:id/painel-espectador/cena-ativa",
        "tag": "Campanhas",
        "publica": false,
        "responseSchema": "CenaRecuperadaDto"
    },
    "CampanhaProjecaoController_listarDocumentosCenaPainelEspectador": {
        "controller": "CampanhaProjecaoController",
        "metodo": "get",
        "caminho": "/campanha/:id/painel-espectador/cena/:cenaId/documento",
        "tag": "Campanhas",
        "publica": false,
        "responseSchema": "CenaDocumentoResumoDto[]"
    },
    "CampanhaProjecaoController_recuperarDocumentoCenaPainelEspectador": {
        "controller": "CampanhaProjecaoController",
        "metodo": "get",
        "caminho": "/campanha/:id/painel-espectador/cena/:cenaId/documento/:documentoId",
        "tag": "Campanhas",
        "publica": false,
        "responseSchema": "DocumentoRecuperadoDto"
    },
    "CampanhaProjecaoController_recuperarEncontroAtivoPainelEspectador": {
        "controller": "CampanhaProjecaoController",
        "metodo": "get",
        "caminho": "/campanha/:id/painel-espectador/encontro-ativo",
        "tag": "Campanhas",
        "publica": false,
        "responseSchema": "EncontroRecuperadoDto"
    },
    "CampanhaProjecaoController_recuperarPreviaJogador": {
        "controller": "CampanhaProjecaoController",
        "metodo": "get",
        "caminho": "/campanha/:id/previa-jogador/:usuarioAlvoId",
        "tag": "Campanhas",
        "publica": false,
        "responseSchema": "CampanhaPreviaJogadorDto"
    },
    "CampanhaProjecaoController_recuperarEncontroAtivoPreviaJogador": {
        "controller": "CampanhaProjecaoController",
        "metodo": "get",
        "caminho": "/campanha/:id/previa-jogador/:usuarioAlvoId/encontro-ativo",
        "tag": "Campanhas",
        "publica": false,
        "responseSchema": "EncontroRecuperadoDto"
    },
    "CampanhaProjecaoController_recuperarFichaPreviaJogador": {
        "controller": "CampanhaProjecaoController",
        "metodo": "get",
        "caminho": "/campanha/:id/previa-jogador/:usuarioAlvoId/ficha/:fichaId",
        "tag": "Campanhas",
        "publica": false,
        "responseSchema": "FichaRecuperadaDto"
    },
    "CenaController_criar": {
        "controller": "CenaController",
        "metodo": "post",
        "caminho": "/campanha/:id/cena",
        "tag": "Cenas",
        "publica": false,
        "requestSchema": "CenaCriarDto",
        "responseSchema": "CenaCriadaDto"
    },
    "CenaController_listarPorCampanha": {
        "controller": "CenaController",
        "metodo": "get",
        "caminho": "/campanha/:id/cena",
        "tag": "Cenas",
        "publica": false,
        "responseSchema": "CenaResumoDto[]"
    },
    "CenaController_reordenar": {
        "controller": "CenaController",
        "metodo": "put",
        "caminho": "/campanha/:id/cena/ordem",
        "tag": "Cenas",
        "publica": false,
        "requestSchema": "CenaReordenarDto",
        "responseSchema": "CenaResumoDto[]"
    },
    "CenaController_recuperar": {
        "controller": "CenaController",
        "metodo": "get",
        "caminho": "/cena/:id",
        "tag": "Cenas",
        "publica": false,
        "responseSchema": "CenaRecuperadaDto"
    },
    "CenaController_abrir": {
        "controller": "CenaController",
        "metodo": "post",
        "caminho": "/cena/:id/abrir",
        "tag": "Cenas",
        "publica": false,
        "responseSchema": "CenaRecuperadaDto"
    },
    "CenaController_encerrar": {
        "controller": "CenaController",
        "metodo": "post",
        "caminho": "/cena/:id/encerrar",
        "tag": "Cenas",
        "publica": false,
        "responseSchema": "CenaRecuperadaDto"
    },
    "CenaController_alterarTipo": {
        "controller": "CenaController",
        "metodo": "post",
        "caminho": "/cena/:id/tipo",
        "tag": "Cenas",
        "publica": false,
        "requestSchema": "CenaTipoAlterarDto",
        "responseSchema": "CenaRecuperadaDto"
    },
    "CenaController_criarEncontro": {
        "controller": "CenaController",
        "metodo": "post",
        "caminho": "/campanha/:id/encontro",
        "tag": "Cenas",
        "publica": false,
        "requestSchema": "EncontroCriarDto",
        "responseSchema": "EncontroCriadoDto"
    },
    "CenaController_encerrarEncontro": {
        "controller": "CenaController",
        "metodo": "post",
        "caminho": "/encontro/:id/encerrar",
        "tag": "Cenas",
        "publica": false,
        "responseSchema": "EncontroRecuperadoDto"
    },
    "CenaController_listarDocumentos": {
        "controller": "CenaController",
        "metodo": "get",
        "caminho": "/cena/:id/documento",
        "tag": "Cenas",
        "publica": false,
        "responseSchema": "CenaDocumentoResumoDto[]"
    },
    "CenaController_anexarDocumento": {
        "controller": "CenaController",
        "metodo": "post",
        "caminho": "/cena/:id/documento",
        "tag": "Cenas",
        "publica": false,
        "requestSchema": "CenaDocumentoAnexarDto",
        "responseSchema": "CenaDocumentoResumoDto[]"
    },
    "CenaController_reordenarDocumentos": {
        "controller": "CenaController",
        "metodo": "put",
        "caminho": "/cena/:id/documento/ordem",
        "tag": "Cenas",
        "publica": false,
        "requestSchema": "CenaDocumentoReordenarDto",
        "responseSchema": "CenaDocumentoResumoDto[]"
    },
    "CenaController_limparFocoDocumento": {
        "controller": "CenaController",
        "metodo": "delete",
        "caminho": "/cena/:id/documento/foco",
        "tag": "Cenas",
        "publica": false,
        "responseSchema": "CenaDocumentoResumoDto[]"
    },
    "CenaController_removerDocumento": {
        "controller": "CenaController",
        "metodo": "delete",
        "caminho": "/cena/:id/documento/:documentoId",
        "tag": "Cenas",
        "publica": false,
        "responseSchema": "CenaDocumentoResumoDto[]"
    },
    "CenaController_focarDocumento": {
        "controller": "CenaController",
        "metodo": "post",
        "caminho": "/cena/:id/documento/:documentoId/focar",
        "tag": "Cenas",
        "publica": false,
        "responseSchema": "CenaDocumentoResumoDto[]"
    },
    "CenaController_apresentarDocumento": {
        "controller": "CenaController",
        "metodo": "post",
        "caminho": "/cena/:id/documento/:documentoId/apresentar",
        "tag": "Cenas",
        "publica": false,
        "responseSchema": "CenaDocumentoResumoDto[]"
    },
    "DocumentoController_criar": {
        "controller": "DocumentoController",
        "metodo": "post",
        "caminho": "/campanha/:campanhaId/documento",
        "tag": "Documentos",
        "publica": false,
        "requestSchema": "DocumentoCriarDto",
        "responseSchema": "DocumentoCriadoDto"
    },
    "DocumentoController_listar": {
        "controller": "DocumentoController",
        "metodo": "get",
        "caminho": "/campanha/:campanhaId/documento",
        "tag": "Documentos",
        "publica": false,
        "responseSchema": "DocumentoResumoDto[]"
    },
    "DocumentoController_buscar": {
        "controller": "DocumentoController",
        "metodo": "get",
        "caminho": "/campanha/:campanhaId/documento/busca",
        "tag": "Documentos",
        "publica": false,
        "responseSchema": "PaginatedResult<DocumentoBuscaResultadoDto>"
    },
    "DocumentoController_reordenar": {
        "controller": "DocumentoController",
        "metodo": "put",
        "caminho": "/campanha/:campanhaId/documento/ordem",
        "tag": "Documentos",
        "publica": false,
        "requestSchema": "DocumentoReordenarDto",
        "responseSchema": "DocumentoResumoDto[]"
    },
    "DocumentoController_recuperar": {
        "controller": "DocumentoController",
        "metodo": "get",
        "caminho": "/documento/:id",
        "tag": "Documentos",
        "publica": false,
        "responseSchema": "DocumentoRecuperadoDto"
    },
    "DocumentoController_alterar": {
        "controller": "DocumentoController",
        "metodo": "put",
        "caminho": "/documento/:id",
        "tag": "Documentos",
        "publica": false,
        "requestSchema": "DocumentoAlterarDto",
        "responseSchema": "DocumentoAlteradoDto"
    },
    "DocumentoController_remover": {
        "controller": "DocumentoController",
        "metodo": "delete",
        "caminho": "/documento/:id",
        "tag": "Documentos",
        "publica": false,
        "responseSchema": "null"
    },
    "DocumentoController_revelar": {
        "controller": "DocumentoController",
        "metodo": "post",
        "caminho": "/documento/:id/revelar",
        "tag": "Documentos",
        "publica": false,
        "responseSchema": "DocumentoReveladoDto"
    },
    "DocumentoController_ocultar": {
        "controller": "DocumentoController",
        "metodo": "post",
        "caminho": "/documento/:id/ocultar",
        "tag": "Documentos",
        "publica": false,
        "responseSchema": "DocumentoOcultadoDto"
    },
    "DocumentoController_alterarImagem": {
        "controller": "DocumentoController",
        "metodo": "post",
        "caminho": "/documento/:id/imagem",
        "tag": "Documentos",
        "publica": false,
        "responseSchema": "DocumentoImagemAlteradaDto"
    },
    "EncontroController_listarPorCampanha": {
        "controller": "EncontroController",
        "metodo": "get",
        "caminho": "/campanha/:id/encontro",
        "tag": "Encontros",
        "publica": false,
        "responseSchema": "EncontroResumoDto[]"
    },
    "EncontroController_recuperar": {
        "controller": "EncontroController",
        "metodo": "get",
        "caminho": "/encontro/:id",
        "tag": "Encontros",
        "publica": false,
        "responseSchema": "EncontroRecuperadoDto"
    },
    "EncontroController_adicionarCombatente": {
        "controller": "EncontroController",
        "metodo": "post",
        "caminho": "/encontro/:id/combatente",
        "tag": "Encontros",
        "publica": false,
        "requestSchema": "EncontroCombatenteAdicionarDto",
        "responseSchema": "EncontroRecuperadoDto"
    },
    "EncontroController_removerCombatente": {
        "controller": "EncontroController",
        "metodo": "delete",
        "caminho": "/encontro/combatente/:id",
        "tag": "Encontros",
        "publica": false,
        "responseSchema": "EncontroRecuperadoDto"
    },
    "EncontroController_alterarIdentidadeAvulso": {
        "controller": "EncontroController",
        "metodo": "put",
        "caminho": "/encontro/combatente/:id/identidade",
        "tag": "Encontros",
        "publica": false,
        "requestSchema": "EncontroCombatenteIdentidadeAlterarDto",
        "responseSchema": "EncontroRecuperadoDto"
    },
    "EncontroController_alterarDadosAvulso": {
        "controller": "EncontroController",
        "metodo": "put",
        "caminho": "/encontro/combatente/:id/dados",
        "tag": "Encontros",
        "publica": false,
        "requestSchema": "EncontroCombatenteDadosAlterarDto",
        "responseSchema": "EncontroRecuperadoDto"
    },
    "EncontroController_ordenarEmpate": {
        "controller": "EncontroController",
        "metodo": "put",
        "caminho": "/encontro/:id/empate",
        "tag": "Encontros",
        "publica": false,
        "requestSchema": "EncontroEmpateOrdenarDto",
        "responseSchema": "EncontroRecuperadoDto"
    },
    "EncontroController_alterarImagemAvulso": {
        "controller": "EncontroController",
        "metodo": "post",
        "caminho": "/encontro/combatente/:id/imagem",
        "tag": "Encontros",
        "publica": false,
        "responseSchema": "EncontroRecuperadoDto"
    },
    "EncontroController_excluirImagemAvulso": {
        "controller": "EncontroController",
        "metodo": "delete",
        "caminho": "/encontro/combatente/:id/imagem",
        "tag": "Encontros",
        "publica": false,
        "responseSchema": "EncontroRecuperadoDto"
    },
    "EncontroController_atribuirIniciativa": {
        "controller": "EncontroController",
        "metodo": "put",
        "caminho": "/encontro/combatente/:id/iniciativa",
        "tag": "Encontros",
        "publica": false,
        "requestSchema": "EncontroCombatenteIniciativaAtribuirDto",
        "responseSchema": "EncontroRecuperadoDto"
    },
    "EncontroController_alterarFormulaIniciativa": {
        "controller": "EncontroController",
        "metodo": "put",
        "caminho": "/encontro/combatente/:id/iniciativa/formula",
        "tag": "Encontros",
        "publica": false,
        "requestSchema": "EncontroCombatenteIniciativaFormulaAlterarDto",
        "responseSchema": "EncontroRecuperadoDto"
    },
    "EncontroController_iniciar": {
        "controller": "EncontroController",
        "metodo": "post",
        "caminho": "/encontro/:id/iniciar",
        "tag": "Encontros",
        "publica": false,
        "responseSchema": "EncontroRecuperadoDto"
    },
    "EncontroController_avancarTurno": {
        "controller": "EncontroController",
        "metodo": "post",
        "caminho": "/encontro/:id/turno/avancar",
        "tag": "Encontros",
        "publica": false,
        "requestSchema": "EncontroTurnoAvancarDto",
        "responseSchema": "EncontroRecuperadoDto"
    },
    "EncontroController_voltarTurno": {
        "controller": "EncontroController",
        "metodo": "post",
        "caminho": "/encontro/:id/turno/voltar",
        "tag": "Encontros",
        "publica": false,
        "responseSchema": "EncontroRecuperadoDto"
    },
    "EncontroController_pedirIniciativa": {
        "controller": "EncontroController",
        "metodo": "post",
        "caminho": "/encontro/:id/iniciativa/pedido",
        "tag": "Encontros",
        "publica": false,
        "responseSchema": "EncontroRecuperadoDto"
    },
    "EncontroController_ajustarVida": {
        "controller": "EncontroController",
        "metodo": "put",
        "caminho": "/encontro/combatente/:id/vida",
        "tag": "Encontros",
        "publica": false,
        "requestSchema": "EncontroCombatenteVidaAjustarDto",
        "responseSchema": "EncontroRecuperadoDto"
    },
    "EncontroController_ajustarEnergia": {
        "controller": "EncontroController",
        "metodo": "put",
        "caminho": "/encontro/combatente/:id/energia",
        "tag": "Encontros",
        "publica": false,
        "requestSchema": "EncontroCombatenteEnergiaAjustarDto",
        "responseSchema": "EncontroRecuperadoDto"
    },
    "EncontroController_aplicarCondicao": {
        "controller": "EncontroController",
        "metodo": "post",
        "caminho": "/encontro/combatente/:id/condicao",
        "tag": "Encontros",
        "publica": false,
        "requestSchema": "EncontroCombatenteCondicaoAtribuirDto",
        "responseSchema": "EncontroRecuperadoDto"
    },
    "EncontroController_removerCondicao": {
        "controller": "EncontroController",
        "metodo": "delete",
        "caminho": "/encontro/combatente/:id/condicao",
        "tag": "Encontros",
        "publica": false,
        "requestSchema": "EncontroCombatenteCondicaoRemoverDto",
        "responseSchema": "EncontroRecuperadoDto"
    },
    "EncontroController_rolarIniciativasFaltantes": {
        "controller": "EncontroController",
        "metodo": "put",
        "caminho": "/encontro/:id/iniciativa",
        "tag": "Encontros",
        "publica": false,
        "requestSchema": "EncontroIniciativaRolarDto",
        "responseSchema": "EncontroRecuperadoDto"
    },
    "FichaController_criar": {
        "controller": "FichaController",
        "metodo": "post",
        "caminho": "/ficha",
        "tag": "Fichas",
        "publica": false,
        "requestSchema": "FichaCriarDto",
        "responseSchema": "FichaCriadaDto"
    },
    "FichaController_listar": {
        "controller": "FichaController",
        "metodo": "get",
        "caminho": "/ficha",
        "tag": "Fichas",
        "publica": false,
        "responseSchema": "FichaResumoDto[]"
    },
    "FichaController_minhas": {
        "controller": "FichaController",
        "metodo": "get",
        "caminho": "/ficha/minhas",
        "tag": "Fichas",
        "publica": false,
        "responseSchema": "FichaResumoDto[]"
    },
    "FichaController_mediasEsquadrao": {
        "controller": "FichaController",
        "metodo": "get",
        "caminho": "/ficha/medias-esquadrao",
        "tag": "Fichas",
        "publica": false,
        "responseSchema": "FichaMediasEsquadraoDto"
    },
    "FichaController_importar": {
        "controller": "FichaController",
        "metodo": "post",
        "caminho": "/ficha/importar",
        "tag": "Fichas",
        "publica": false,
        "requestSchema": "FichaImportarDto",
        "responseSchema": "FichaImportadaDto"
    },
    "FichaController_criarCriatura": {
        "controller": "FichaController",
        "metodo": "post",
        "caminho": "/ficha/criatura",
        "tag": "Fichas",
        "publica": false,
        "requestSchema": "FichaCriaturaCriarDto",
        "responseSchema": "FichaCriaturaCriadaDto"
    },
    "FichaController_recuperarCriatura": {
        "controller": "FichaController",
        "metodo": "get",
        "caminho": "/ficha/criatura/:id",
        "tag": "Fichas",
        "publica": false,
        "responseSchema": "FichaCriaturaRecuperadaDto"
    },
    "FichaController_alterarCriatura": {
        "controller": "FichaController",
        "metodo": "put",
        "caminho": "/ficha/criatura/:id",
        "tag": "Fichas",
        "publica": false,
        "requestSchema": "FichaCriaturaAlterarDto",
        "responseSchema": "FichaCriaturaAlteradaDto"
    },
    "FichaController_criarNpc": {
        "controller": "FichaController",
        "metodo": "post",
        "caminho": "/ficha/npc",
        "tag": "Fichas",
        "publica": false,
        "requestSchema": "FichaNpcCriarDto",
        "responseSchema": "FichaNpcCriadaDto"
    },
    "FichaController_recuperarNpc": {
        "controller": "FichaController",
        "metodo": "get",
        "caminho": "/ficha/npc/:id",
        "tag": "Fichas",
        "publica": false,
        "responseSchema": "FichaNpcRecuperadaDto"
    },
    "FichaController_alterarNpc": {
        "controller": "FichaController",
        "metodo": "put",
        "caminho": "/ficha/npc/:id",
        "tag": "Fichas",
        "publica": false,
        "requestSchema": "FichaNpcAlterarDto",
        "responseSchema": "FichaNpcAlteradaDto"
    },
    "FichaController_alterarVitalidadeNpc": {
        "controller": "FichaController",
        "metodo": "patch",
        "caminho": "/ficha/npc/:id/vitalidade",
        "tag": "Fichas",
        "publica": false,
        "requestSchema": "FichaNpcVitalidadeAlterarDto",
        "responseSchema": "FichaNpcAlteradaDto"
    },
    "FichaController_recuperar": {
        "controller": "FichaController",
        "metodo": "get",
        "caminho": "/ficha/:id",
        "tag": "Fichas",
        "publica": false,
        "responseSchema": "FichaRecuperadaDto"
    },
    "FichaController_alterar": {
        "controller": "FichaController",
        "metodo": "put",
        "caminho": "/ficha/:id",
        "tag": "Fichas",
        "publica": false,
        "requestSchema": "FichaAlterarDto",
        "responseSchema": "FichaAlteradaDto"
    },
    "FichaController_alterarVitalidade": {
        "controller": "FichaController",
        "metodo": "patch",
        "caminho": "/ficha/:id/vitalidade",
        "tag": "Fichas",
        "publica": false,
        "requestSchema": "FichaVitalidadeAlterarDto",
        "responseSchema": "FichaAlteradaDto"
    },
    "FichaController_alterarImagem": {
        "controller": "FichaController",
        "metodo": "post",
        "caminho": "/ficha/:id/imagem",
        "tag": "Fichas",
        "publica": false,
        "responseSchema": "FichaImagemAlteradaDto"
    },
    "FichaController_excluirImagem": {
        "controller": "FichaController",
        "metodo": "delete",
        "caminho": "/ficha/:id/imagem",
        "tag": "Fichas",
        "publica": false,
        "responseSchema": "FichaImagemAlteradaDto"
    },
    "FichaController_excluir": {
        "controller": "FichaController",
        "metodo": "delete",
        "caminho": "/ficha/:id",
        "tag": "Fichas",
        "publica": false,
        "responseSchema": "null"
    },
    "FichaController_duplicar": {
        "controller": "FichaController",
        "metodo": "post",
        "caminho": "/ficha/:id/duplicar",
        "tag": "Fichas",
        "publica": false,
        "responseSchema": "FichaCriadaDto"
    },
    "FichaController_atribuirCampanha": {
        "controller": "FichaController",
        "metodo": "put",
        "caminho": "/ficha/:id/campanha",
        "tag": "Fichas",
        "publica": false,
        "requestSchema": "FichaCampanhaAtribuirDto",
        "responseSchema": "FichaCampanhaAtribuidaDto"
    },
    "FichaController_pegarItemInventario": {
        "controller": "FichaController",
        "metodo": "post",
        "caminho": "/ficha/:id/inventario/item/pegar",
        "tag": "Fichas",
        "publica": false,
        "requestSchema": "Omit",
        "responseSchema": "FichaRecuperadaDto"
    },
    "FichaController_mandarItemInventarioParaBase": {
        "controller": "FichaController",
        "metodo": "post",
        "caminho": "/ficha/:id/inventario/item/mandar-para-base",
        "tag": "Fichas",
        "publica": false,
        "requestSchema": "Omit",
        "responseSchema": "FichaRecuperadaDto"
    },
    "FichaController_listarAcessos": {
        "controller": "FichaController",
        "metodo": "get",
        "caminho": "/ficha/:id/acesso",
        "tag": "Fichas",
        "publica": false,
        "responseSchema": "FichaAcessoResumoDto[]"
    },
    "FichaController_concederAcesso": {
        "controller": "FichaController",
        "metodo": "post",
        "caminho": "/ficha/:id/acesso",
        "tag": "Fichas",
        "publica": false,
        "requestSchema": "FichaAcessoConcederDto",
        "responseSchema": "FichaAcessoConcedidoDto"
    },
    "FichaController_revogarAcesso": {
        "controller": "FichaController",
        "metodo": "delete",
        "caminho": "/ficha/:id/acesso/:usuarioId",
        "tag": "Fichas",
        "publica": false,
        "responseSchema": "FichaAcessoRevogadoDto"
    },
    "FichaAgenteController_criar": {
        "controller": "FichaAgenteController",
        "metodo": "post",
        "caminho": "/ficha/agente",
        "tag": "Fichas",
        "publica": false,
        "requestSchema": "FichaAgenteCriarDto",
        "responseSchema": "FichaAgenteRecuperadaDto"
    },
    "FichaAgenteController_trazer": {
        "controller": "FichaAgenteController",
        "metodo": "post",
        "caminho": "/ficha/agente/copias",
        "tag": "Fichas",
        "publica": false,
        "requestSchema": "FichaAgenteCopiaCriarDto",
        "responseSchema": "FichaAgenteRecuperadaDto"
    },
    "FichaAgenteController_listarOriginais": {
        "controller": "FichaAgenteController",
        "metodo": "get",
        "caminho": "/ficha/agente/originais",
        "tag": "Fichas",
        "publica": false,
        "responseSchema": "readonly[]"
    },
    "FichaAgenteController_listarCopias": {
        "controller": "FichaAgenteController",
        "metodo": "get",
        "caminho": "/ficha/agente/copias",
        "tag": "Fichas",
        "publica": false,
        "responseSchema": "FichaResumoDto[]"
    },
    "FichaAgenteController_recuperar": {
        "controller": "FichaAgenteController",
        "metodo": "get",
        "caminho": "/ficha/agente/:id",
        "tag": "Fichas",
        "publica": false,
        "responseSchema": "FichaAgenteRecuperadaDto"
    },
    "FichaAgenteController_lerOriginal": {
        "controller": "FichaAgenteController",
        "metodo": "get",
        "caminho": "/ficha/agente/:id/original",
        "tag": "Fichas",
        "publica": false,
        "responseSchema": "FichaLeituraDto"
    },
    "FichaAgenteController_alterar": {
        "controller": "FichaAgenteController",
        "metodo": "post",
        "caminho": "/ficha/agente/:id/mudancas",
        "tag": "Fichas",
        "publica": false,
        "requestSchema": "FichaAgenteAlterarDto",
        "responseSchema": "FichaAgenteRevisoesDto"
    },
    "FichaAgenteController_listarRevisoes": {
        "controller": "FichaAgenteController",
        "metodo": "get",
        "caminho": "/ficha/agente/:id/mudancas",
        "tag": "Fichas",
        "publica": false,
        "responseSchema": "FichaAgenteRevisoesDto"
    },
    "FichaAgenteController_listarHistorico": {
        "controller": "FichaAgenteController",
        "metodo": "get",
        "caminho": "/ficha/agente/:id/historico",
        "tag": "Fichas",
        "publica": false,
        "responseSchema": "FichaAgenteRevisaoDto[]"
    },
    "FichaAgenteController_restaurar": {
        "controller": "FichaAgenteController",
        "metodo": "post",
        "caminho": "/ficha/agente/:id/restaurar",
        "tag": "Fichas",
        "publica": false,
        "requestSchema": "FichaAgenteRestaurarDto",
        "responseSchema": "FichaAgenteRevisoesDto"
    },
    "LivroPacoteController_exportarPublicados": {
        "controller": "LivroPacoteController",
        "metodo": "get",
        "caminho": "/livros/pacotes/publicados",
        "tag": "Livros de regras",
        "publica": false,
        "responseSchema": "LivroPacoteDto"
    },
    "LivroController_listar": {
        "controller": "LivroController",
        "metodo": "get",
        "caminho": "/livros",
        "tag": "Livros de regras",
        "publica": true,
        "responseSchema": "LivroResumoDto[]"
    },
    "LivroController_recuperar": {
        "controller": "LivroController",
        "metodo": "get",
        "caminho": "/livros/:codigo",
        "tag": "Livros de regras",
        "publica": true,
        "responseSchema": "LivroLeituraDto"
    },
    "LivroController_listarVersoes": {
        "controller": "LivroController",
        "metodo": "get",
        "caminho": "/livros/:codigo/versoes",
        "tag": "Livros de regras",
        "publica": false,
        "responseSchema": "LivroVersaoResumoDto[]"
    },
    "LivroController_recuperarPublicada": {
        "controller": "LivroController",
        "metodo": "get",
        "caminho": "/livros/:codigo/publicada",
        "tag": "Livros de regras",
        "publica": true,
        "responseSchema": "LivroLeituraDto"
    },
    "LivroController_recuperarMudancasPublicadas": {
        "controller": "LivroController",
        "metodo": "get",
        "caminho": "/livros/:codigo/mudancas",
        "tag": "Livros de regras",
        "publica": true,
        "responseSchema": "LivroMudancasPublicadasDto"
    },
    "LivroController_recuperarVersao": {
        "controller": "LivroController",
        "metodo": "get",
        "caminho": "/livros/:codigo/versoes/:id",
        "tag": "Livros de regras",
        "publica": false,
        "responseSchema": "LivroVersaoRecuperadaDto"
    },
    "LivroController_publicar": {
        "controller": "LivroController",
        "metodo": "post",
        "caminho": "/livros/:codigo/publicacoes",
        "tag": "Livros de regras",
        "publica": false,
        "requestSchema": "Omit",
        "responseSchema": "LivroPublicadoDto"
    },
    "RegraPecaController_listar": {
        "controller": "RegraPecaController",
        "metodo": "get",
        "caminho": "/livros/:codigo/pecas",
        "tag": "Livros de regras",
        "publica": false,
        "responseSchema": "RegraPecaArvoreItemDto[]"
    },
    "RegraPecaController_criar": {
        "controller": "RegraPecaController",
        "metodo": "post",
        "caminho": "/livros/:codigo/pecas",
        "tag": "Livros de regras",
        "publica": false,
        "requestSchema": "Omit",
        "responseSchema": "RegraPecaCriadaDto"
    },
    "RegraPecaController_recuperar": {
        "controller": "RegraPecaController",
        "metodo": "get",
        "caminho": "/livros/:codigo/pecas/:id",
        "tag": "Livros de regras",
        "publica": false,
        "responseSchema": "RegraPecaRecuperadaDto"
    },
    "RegraPecaController_alterarDados": {
        "controller": "RegraPecaController",
        "metodo": "patch",
        "caminho": "/livros/:codigo/pecas/:id/dados",
        "tag": "Livros de regras",
        "publica": false,
        "requestSchema": "Omit",
        "responseSchema": "RegraPecaAlteradaDto"
    },
    "RegraPecaController_alterarNome": {
        "controller": "RegraPecaController",
        "metodo": "patch",
        "caminho": "/livros/:codigo/pecas/:id/nome",
        "tag": "Livros de regras",
        "publica": false,
        "requestSchema": "Omit",
        "responseSchema": "RegraPecaNomeAlteradaDto"
    },
    "RegraPecaController_alterarPosicao": {
        "controller": "RegraPecaController",
        "metodo": "patch",
        "caminho": "/livros/:codigo/pecas/:id/posicao",
        "tag": "Livros de regras",
        "publica": false,
        "requestSchema": "Omit",
        "responseSchema": "RegraPecaMovidaDto"
    },
    "RegraPecaController_duplicar": {
        "controller": "RegraPecaController",
        "metodo": "post",
        "caminho": "/livros/:codigo/pecas/:id/duplicacoes",
        "tag": "Livros de regras",
        "publica": false,
        "responseSchema": "RegraPecaDuplicadaDto"
    },
    "RegraPecaController_excluir": {
        "controller": "RegraPecaController",
        "metodo": "delete",
        "caminho": "/livros/:codigo/pecas/:id",
        "tag": "Livros de regras",
        "publica": false,
        "responseSchema": "RegraPecaExcluidaDto"
    },
    "RegraPecaController_restaurar": {
        "controller": "RegraPecaController",
        "metodo": "post",
        "caminho": "/livros/:codigo/pecas/:id/restauracoes",
        "tag": "Livros de regras",
        "publica": false,
        "responseSchema": "RegraPecaRestauradaDto"
    },
    "PaginaCadernoController_listar": {
        "controller": "PaginaCadernoController",
        "metodo": "get",
        "caminho": "/campanha/:campanhaId/caderno/paginas",
        "tag": "Caderno",
        "publica": false,
        "responseSchema": "PaginaCadernoResumoDto[]"
    },
    "PaginaCadernoController_listarEsquadrao": {
        "controller": "PaginaCadernoController",
        "metodo": "get",
        "caminho": "/campanha/:campanhaId/caderno/esquadrao/paginas",
        "tag": "Caderno",
        "publica": false,
        "responseSchema": "PaginaCadernoResumoDto[]"
    },
    "PaginaCadernoController_listarMembro": {
        "controller": "PaginaCadernoController",
        "metodo": "get",
        "caminho": "/campanha/:campanhaId/caderno/membros/:usuarioId/paginas",
        "tag": "Caderno",
        "publica": false,
        "responseSchema": "PaginaCadernoResumoDto[]"
    },
    "PaginaCadernoController_recuperar": {
        "controller": "PaginaCadernoController",
        "metodo": "get",
        "caminho": "/pagina-caderno/:id",
        "tag": "Caderno",
        "publica": false,
        "responseSchema": "PaginaCadernoDto"
    },
    "PaginaCadernoController_criar": {
        "controller": "PaginaCadernoController",
        "metodo": "post",
        "caminho": "/campanha/:campanhaId/caderno/paginas",
        "tag": "Caderno",
        "publica": false,
        "requestSchema": "PaginaCadernoCriarDto",
        "responseSchema": "PaginaCadernoDto"
    },
    "PaginaCadernoController_criarEsquadrao": {
        "controller": "PaginaCadernoController",
        "metodo": "post",
        "caminho": "/campanha/:campanhaId/caderno/esquadrao/paginas",
        "tag": "Caderno",
        "publica": false,
        "requestSchema": "PaginaCadernoEsquadraoCriarDto",
        "responseSchema": "PaginaCadernoEsquadraoEstadoDto"
    },
    "PaginaCadernoController_recuperarEstadoEsquadrao": {
        "controller": "PaginaCadernoController",
        "metodo": "get",
        "caminho": "/pagina-caderno/:id/esquadrao/estado",
        "tag": "Caderno",
        "publica": false,
        "responseSchema": "PaginaCadernoEsquadraoEstadoDto"
    },
    "PaginaCadernoController_alterarEsquadrao": {
        "controller": "PaginaCadernoController",
        "metodo": "put",
        "caminho": "/pagina-caderno/:id/esquadrao/alteracoes",
        "tag": "Caderno",
        "publica": false,
        "requestSchema": "PaginaCadernoEsquadraoAlterarDto",
        "responseSchema": "PaginaCadernoEsquadraoAlteradaDto"
    },
    "PaginaCadernoController_excluirEsquadrao": {
        "controller": "PaginaCadernoController",
        "metodo": "delete",
        "caminho": "/pagina-caderno/:id/esquadrao",
        "tag": "Caderno",
        "publica": false,
        "responseSchema": "null"
    },
    "PaginaCadernoController_alterarPrivacidade": {
        "controller": "PaginaCadernoController",
        "metodo": "put",
        "caminho": "/pagina-caderno/:id/privacidade",
        "tag": "Caderno",
        "publica": false,
        "requestSchema": "PaginaCadernoPrivacidadeAlterarDto",
        "responseSchema": "PaginaCadernoPrivacidadeAlteradaDto"
    },
    "PaginaCadernoController_alterar": {
        "controller": "PaginaCadernoController",
        "metodo": "put",
        "caminho": "/pagina-caderno/:id",
        "tag": "Caderno",
        "publica": false,
        "requestSchema": "PaginaCadernoAlterarDto",
        "responseSchema": "PaginaCadernoDto"
    },
    "PaginaCadernoController_excluir": {
        "controller": "PaginaCadernoController",
        "metodo": "delete",
        "caminho": "/pagina-caderno/:id",
        "tag": "Caderno",
        "publica": false,
        "responseSchema": "null"
    },
    "PaginaCadernoController_buscar": {
        "controller": "PaginaCadernoController",
        "metodo": "get",
        "caminho": "/campanha/:campanhaId/busca",
        "tag": "Caderno",
        "publica": false,
        "responseSchema": "PaginatedResult<BuscaCampanhaResultadoDto>"
    },
    "PatchnoteController_listar": {
        "controller": "PatchnoteController",
        "metodo": "get",
        "caminho": "/patchnote",
        "tag": "Patchnotes",
        "publica": true,
        "responseSchema": "PatchnoteResumoDto[]"
    },
    "PatchnoteController_recuperar": {
        "controller": "PatchnoteController",
        "metodo": "get",
        "caminho": "/patchnote/:versao",
        "tag": "Patchnotes",
        "publica": true,
        "responseSchema": "PatchnoteRecuperadoDto"
    },
    "PatchnoteController_reiniciarCache": {
        "controller": "PatchnoteController",
        "metodo": "post",
        "caminho": "/patchnote/cache/reiniciar",
        "tag": "Patchnotes",
        "publica": false,
        "responseSchema": "PatchnoteCacheReiniciadoDto"
    },
    "QuadroController_recuperar": {
        "controller": "QuadroController",
        "metodo": "get",
        "caminho": "/campanha/:campanhaId/quadro",
        "tag": "Quadro",
        "publica": false,
        "responseSchema": "QuadroDto"
    },
    "QuadroController_recuperarJogadores": {
        "controller": "QuadroController",
        "metodo": "get",
        "caminho": "/campanha/:campanhaId/quadro-jogadores",
        "tag": "Quadro",
        "publica": false,
        "responseSchema": "QuadroDto"
    },
    "QuadroController_recuperarJogadoresPrevia": {
        "controller": "QuadroController",
        "metodo": "get",
        "caminho": "/campanha/:campanhaId/quadro-jogadores/previa/:usuarioAlvoId",
        "tag": "Quadro",
        "publica": false,
        "responseSchema": "QuadroDto"
    },
    "QuadroController_criarPagina": {
        "controller": "QuadroController",
        "metodo": "post",
        "caminho": "/campanha/:campanhaId/quadro-pagina",
        "tag": "Quadro",
        "publica": false,
        "requestSchema": "QuadroPaginaCriarDto",
        "responseSchema": "QuadroPaginaCriadaDto"
    },
    "QuadroController_criarNota": {
        "controller": "QuadroController",
        "metodo": "post",
        "caminho": "/campanha/:campanhaId/quadro-nota",
        "tag": "Quadro",
        "publica": false,
        "requestSchema": "QuadroNotaCriarDto",
        "responseSchema": "QuadroNotaCriadaDto"
    },
    "QuadroController_alterarNota": {
        "controller": "QuadroController",
        "metodo": "put",
        "caminho": "/quadro-nota/:id",
        "tag": "Quadro",
        "publica": false,
        "requestSchema": "QuadroNotaAlterarDto",
        "responseSchema": "QuadroNotaAlteradaDto"
    },
    "QuadroController_excluirNota": {
        "controller": "QuadroController",
        "metodo": "delete",
        "caminho": "/quadro-nota/:id",
        "tag": "Quadro",
        "publica": false,
        "responseSchema": "null"
    },
    "QuadroController_criarLugar": {
        "controller": "QuadroController",
        "metodo": "post",
        "caminho": "/campanha/:campanhaId/quadro-lugar",
        "tag": "Quadro",
        "publica": false,
        "requestSchema": "QuadroLugarCriarDto",
        "responseSchema": "QuadroLugarCriadoDto"
    },
    "QuadroController_revelarDocumento": {
        "controller": "QuadroController",
        "metodo": "post",
        "caminho": "/quadro-documento/:documentoId/revelar",
        "tag": "Quadro",
        "publica": false,
        "responseSchema": "QuadroDocumentoReveladoDto"
    },
    "QuadroController_criarLugarMestre": {
        "controller": "QuadroController",
        "metodo": "post",
        "caminho": "/quadro-lugar/:id/mestre",
        "tag": "Quadro",
        "publica": false,
        "requestSchema": "QuadroLugarMestreCriarDto",
        "responseSchema": "QuadroLugarMestreCriadoDto"
    },
    "QuadroController_alterarPosicaoLugar": {
        "controller": "QuadroController",
        "metodo": "put",
        "caminho": "/quadro-lugar/:id/posicao",
        "tag": "Quadro",
        "publica": false,
        "requestSchema": "QuadroLugarPosicaoAlterarDto",
        "responseSchema": "QuadroLugarPosicaoAlteradaDto"
    },
    "QuadroController_alterarQuandoLugar": {
        "controller": "QuadroController",
        "metodo": "put",
        "caminho": "/quadro-lugar/:id/quando",
        "tag": "Quadro",
        "publica": false,
        "requestSchema": "QuadroLugarQuandoAlterarDto",
        "responseSchema": "QuadroLugarQuandoAlteradoDto"
    },
    "QuadroController_alterarCategoriaLugar": {
        "controller": "QuadroController",
        "metodo": "put",
        "caminho": "/quadro-lugar/:id/categoria",
        "tag": "Quadro",
        "publica": false,
        "requestSchema": "QuadroLugarCategoriaAlterarDto",
        "responseSchema": "QuadroLugarCategoriaAlteradaDto"
    },
    "QuadroController_removerLugar": {
        "controller": "QuadroController",
        "metodo": "delete",
        "caminho": "/quadro-lugar/:id",
        "tag": "Quadro",
        "publica": false,
        "responseSchema": "null"
    },
    "QuadroController_criarFio": {
        "controller": "QuadroController",
        "metodo": "post",
        "caminho": "/campanha/:campanhaId/quadro-fio",
        "tag": "Quadro",
        "publica": false,
        "requestSchema": "QuadroFioCriarDto",
        "responseSchema": "QuadroFioCriadoDto"
    },
    "QuadroController_alterarFio": {
        "controller": "QuadroController",
        "metodo": "put",
        "caminho": "/quadro-fio/:id",
        "tag": "Quadro",
        "publica": false,
        "requestSchema": "QuadroFioAlterarDto",
        "responseSchema": "QuadroFioAlteradoDto"
    },
    "QuadroController_excluirFio": {
        "controller": "QuadroController",
        "metodo": "delete",
        "caminho": "/quadro-fio/:id",
        "tag": "Quadro",
        "publica": false,
        "responseSchema": "null"
    },
    "QuadroController_criarZona": {
        "controller": "QuadroController",
        "metodo": "post",
        "caminho": "/campanha/:campanhaId/quadro-zona",
        "tag": "Quadro",
        "publica": false,
        "requestSchema": "QuadroZonaCriarDto",
        "responseSchema": "QuadroZonaCriadaDto"
    },
    "QuadroController_alterarZona": {
        "controller": "QuadroController",
        "metodo": "put",
        "caminho": "/quadro-zona/:id",
        "tag": "Quadro",
        "publica": false,
        "requestSchema": "QuadroZonaAlterarDto",
        "responseSchema": "QuadroZonaAlteradaDto"
    },
    "QuadroController_excluirZona": {
        "controller": "QuadroController",
        "metodo": "delete",
        "caminho": "/quadro-zona/:id",
        "tag": "Quadro",
        "publica": false,
        "responseSchema": "null"
    },
    "QuadroController_criarCategoria": {
        "controller": "QuadroController",
        "metodo": "post",
        "caminho": "/campanha/:campanhaId/quadro-categoria",
        "tag": "Quadro",
        "publica": false,
        "requestSchema": "QuadroCategoriaCriarDto",
        "responseSchema": "QuadroCategoriaCriadaDto"
    },
    "QuadroController_alterarCategoria": {
        "controller": "QuadroController",
        "metodo": "put",
        "caminho": "/quadro-categoria/:id",
        "tag": "Quadro",
        "publica": false,
        "requestSchema": "QuadroCategoriaAlterarDto",
        "responseSchema": "QuadroCategoriaAlteradaDto"
    },
    "QuadroController_excluirCategoria": {
        "controller": "QuadroController",
        "metodo": "delete",
        "caminho": "/quadro-categoria/:id",
        "tag": "Quadro",
        "publica": false,
        "responseSchema": "null"
    },
    "RolagemController_registrar": {
        "controller": "RolagemController",
        "metodo": "post",
        "caminho": "/ficha/:id/rolagem",
        "tag": "Rolagens",
        "publica": false,
        "requestSchema": "RolagemRegistrarDto",
        "responseSchema": "RolagemResumoDto"
    },
    "RolagemController_registrarAvulso": {
        "controller": "RolagemController",
        "metodo": "post",
        "caminho": "/encontro/:encontroId/combatente/:combatenteId/rolagem",
        "tag": "Rolagens",
        "publica": false,
        "requestSchema": "RolagemRegistrarDto",
        "responseSchema": "RolagemResumoDto"
    },
    "RolagemController_registrarCampanhaAvulsa": {
        "controller": "RolagemController",
        "metodo": "post",
        "caminho": "/campanha/:id/rolagem-avulsa",
        "tag": "Rolagens",
        "publica": false,
        "requestSchema": "RolagemRegistrarDto",
        "responseSchema": "RolagemResumoDto"
    },
    "RolagemController_listarHistorico": {
        "controller": "RolagemController",
        "metodo": "get",
        "caminho": "/ficha/:id/rolagem",
        "tag": "Rolagens",
        "publica": false,
        "responseSchema": "PaginatedResult<RolagemResumoDto>"
    },
    "RolagemController_listarFeed": {
        "controller": "RolagemController",
        "metodo": "get",
        "caminho": "/campanha/:id/rolagem",
        "tag": "Rolagens",
        "publica": false,
        "responseSchema": "RolagemResumoDto[]"
    },
    "RolagemController_excluir": {
        "controller": "RolagemController",
        "metodo": "delete",
        "caminho": "/rolagem/:id",
        "tag": "Rolagens",
        "publica": false,
        "responseSchema": "RolagemExcluidaDto"
    },
    "UsuarioController_recuperarPerfil": {
        "controller": "UsuarioController",
        "metodo": "get",
        "caminho": "/usuario/perfil",
        "tag": "Usuários",
        "publica": false,
        "responseSchema": "UsuarioRecuperadoDto"
    },
    "UsuarioController_alterarPerfil": {
        "controller": "UsuarioController",
        "metodo": "patch",
        "caminho": "/usuario/perfil",
        "tag": "Usuários",
        "publica": false,
        "requestSchema": "UsuarioPerfilAlterarDto",
        "responseSchema": "UsuarioPerfilAlteradoDto"
    },
    "UsuarioController_alterarSenha": {
        "controller": "UsuarioController",
        "metodo": "patch",
        "caminho": "/usuario/senha",
        "tag": "Usuários",
        "publica": false,
        "requestSchema": "UsuarioSenhaAlterarDto",
        "responseSchema": "UsuarioSenhaAlteradaDto"
    },
    "UsuarioController_excluirConta": {
        "controller": "UsuarioController",
        "metodo": "delete",
        "caminho": "/usuario",
        "tag": "Usuários",
        "publica": false,
        "responseSchema": "null"
    },
    "UsuarioController_listar": {
        "controller": "UsuarioController",
        "metodo": "get",
        "caminho": "/usuario/admin",
        "tag": "Usuários",
        "publica": false,
        "responseSchema": "UsuarioListadosDto"
    },
    "UsuarioController_criar": {
        "controller": "UsuarioController",
        "metodo": "post",
        "caminho": "/usuario/admin",
        "tag": "Usuários",
        "publica": false,
        "requestSchema": "UsuarioAdministrativoCriarDto",
        "responseSchema": "UsuarioCriadoDto"
    },
    "UsuarioController_alterar": {
        "controller": "UsuarioController",
        "metodo": "patch",
        "caminho": "/usuario/admin/:id",
        "tag": "Usuários",
        "publica": false,
        "requestSchema": "UsuarioPerfilAlterarDto",
        "responseSchema": "UsuarioPerfilAlteradoDto"
    },
    "UsuarioController_excluir": {
        "controller": "UsuarioController",
        "metodo": "delete",
        "caminho": "/usuario/admin/:id",
        "tag": "Usuários",
        "publica": false,
        "responseSchema": "null"
    },
    "UsuarioController_reativar": {
        "controller": "UsuarioController",
        "metodo": "patch",
        "caminho": "/usuario/admin/:id/reativar",
        "tag": "Usuários",
        "publica": false,
        "responseSchema": "UsuarioReativadoDto"
    },
    "UsuarioController_alterarTipo": {
        "controller": "UsuarioController",
        "metodo": "patch",
        "caminho": "/usuario/admin/:id/tipo",
        "tag": "Usuários",
        "publica": false,
        "requestSchema": "UsuarioTipoAlterarDto",
        "responseSchema": "UsuarioTipoAlteradoDto"
    },
    "UsuarioController_resetarSenha": {
        "controller": "UsuarioController",
        "metodo": "patch",
        "caminho": "/usuario/admin/:id/senha",
        "tag": "Usuários",
        "publica": false,
        "requestSchema": "UsuarioSenhaResetarDto",
        "responseSchema": "UsuarioSenhaResetadaDto"
    },
    "HealthController_verificar": {
        "controller": "HealthController",
        "metodo": "get",
        "caminho": "/health",
        "tag": "Operação",
        "publica": true,
        "responseSchema": "object"
    }
} as const;
