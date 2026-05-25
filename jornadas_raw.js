const jornadasData = [
            {
                numero: 1, fechas: [
                    {
                        dia: 'Viernes 15 de Mayo', esSabado: false,
                        partidos: [
                            { hora: '10:00', equipo1: 'Metros', equipo2: 'Tiburones del Este', carreras1: 7, carreras2: 2 },
                            { hora: '11:40', equipo1: 'Los Santiagueros', equipo2: 'Guerreros de CH', carreras1: 4, carreras2: 5 },
                            { hora: '1:20', equipo1: 'Wao Pedro', equipo2: 'Union', carreras1: 10, carreras2: 7 },
                            { hora: '3:00', equipo1: 'Royals del Cerro', equipo2: 'Carlos x Siempre', carreras1: 1, carreras2: 5 },
                            { hora: '4:40', equipo1: 'Gigantes del Vedado', equipo2: 'La Oficina', carreras1: 4, carreras2: 6 }
                        ]
                    },
                    {
                        dia: 'Sabado 16 de Mayo', esSabado: true,
                        partidos: [
                            { hora: '9:00', equipo1: 'Indomables', equipo2: 'Bebedores', carreras1: 8, carreras2: 9 },
                            { hora: '10:40', equipo1: 'Alazanes', equipo2: 'W. Sox', carreras1: 4, carreras2: 7 },
                            { hora: '12:20', equipo1: 'Avengers', equipo2: 'Titanes', carreras1: 4, carreras2: 13 },
                            { hora: '2:00', equipo1: 'Guerreros de PN', equipo2: 'Huracanes', carreras1: 5, carreras2: 7 },
                            { hora: '3:40', equipo1: 'Indios', equipo2: 'Nacionales', carreras1: 8, carreras2: 4 }
                        ]
                    }
                ]
            },
            {
                numero: 2, fechas: [
                    {
                        dia: 'Viernes 22 de Mayo', esSabado: false,
                        partidos: [
                            { hora: '10:00', equipo1: 'W. Sox', equipo2: 'Nacionales' },
                            { hora: '11:40', equipo1: 'Alazanes', equipo2: 'Indios' },
                            { hora: '1:20', equipo1: 'Guerreros de PN', equipo2: 'Royals del Cerro' },
                            { hora: '3:00', equipo1: 'Union', equipo2: 'Huracanes' },
                            { hora: '4:40', equipo1: 'Bebedores', equipo2: 'Gigantes del Vedado' }
                        ]
                    },
                    {
                        dia: 'Sabado 23 de Mayo', esSabado: true,
                        partidos: [
                            { hora: '9:00', equipo1: 'Titanes', equipo2: 'Los Santiagueros' },
                            { hora: '10:40', equipo1: 'Carlos x Siempre', equipo2: 'Avengers' },
                            { hora: '12:20', equipo1: 'Guerreros de CH', equipo2: 'Wao Pedro' },
                            { hora: '2:00', equipo1: 'La Oficina', equipo2: 'Metros' },
                            { hora: '3:40', equipo1: 'Tiburones del Este', equipo2: 'Indomables' }
                        ]
                    }
                ]
            },
            {
                numero: 3, fechas: [
                    {
                        dia: 'Viernes 29 de Mayo', esSabado: false,
                        partidos: [
                            { hora: '10:00', equipo1: 'Avengers', equipo2: 'Guerreros de CH' },
                            { hora: '11:40', equipo1: 'Indomables', equipo2: 'Metros' },
                            { hora: '1:20', equipo1: 'Union', equipo2: 'Royals del Cerro' },
                            { hora: '3:00', equipo1: 'Wao Pedro', equipo2: 'Los Santiagueros' },
                            { hora: '4:40', equipo1: 'La Oficina', equipo2: 'Tiburones del Este' }
                        ]
                    },
                    {
                        dia: 'Sabado 30 de Mayo', esSabado: true,
                        partidos: [
                            { hora: '9:00', equipo1: 'Indios', equipo2: 'Bebedores' },
                            { hora: '10:40', equipo1: 'Nacionales', equipo2: 'Alazanes' },
                            { hora: '12:20', equipo1: 'Huracanes', equipo2: 'Carlos x Siempre' },
                            { hora: '2:00', equipo1: 'Titanes', equipo2: 'Guerreros de PN' },
                            { hora: '3:40', equipo1: 'W. Sox', equipo2: 'Gigantes del Vedado' }
                        ]
                    }
                ]
            },
            {
                numero: 4, fechas: [
                    {
                        dia: 'Viernes 5 de Junio', esSabado: false,
                        partidos: [
                            { hora: '10:00', equipo1: 'Titanes', equipo2: 'Union' },
                            { hora: '11:40', equipo1: 'Huracanes', equipo2: 'Royals del Cerro' },
                            { hora: '1:20', equipo1: 'Indios', equipo2: 'W. Sox' },
                            { hora: '3:00', equipo1: 'Carlos x Siempre', equipo2: 'Wao Pedro' },
                            { hora: '4:40', equipo1: 'Nacionales', equipo2: 'Bebedores' }
                        ]
                    },
                    {
                        dia: 'Sabado 6 de Junio', esSabado: true,
                        partidos: [
                            { hora: '9:00', equipo1: 'Gigantes del Vedado', equipo2: 'Metros' },
                            { hora: '10:40', equipo1: 'Los Santiagueros', equipo2: 'Avengers' },
                            { hora: '12:20', equipo1: 'La Oficina', equipo2: 'Indomables' },
                            { hora: '2:00', equipo1: 'Tiburones del Este', equipo2: 'Alazanes' },
                            { hora: '3:40', equipo1: 'Guerreros de CH', equipo2: 'Guerreros de PN' }
                        ]
                    }
                ]
            },
            {
                numero: 5, fechas: [
                    {
                        dia: 'Viernes 12 de Junio', esSabado: false,
                        partidos: [
                            { hora: '10:00', equipo1: 'Indomables', equipo2: 'Alazanes' },
                            { hora: '11:40', equipo1: 'Guerreros de CH', equipo2: 'Titanes' },
                            { hora: '1:20', equipo1: 'Guerreros de PN', equipo2: 'Union' },
                            { hora: '3:00', equipo1: 'Royals del Cerro', equipo2: 'Avengers' },
                            { hora: '4:40', equipo1: 'Tiburones del Este', equipo2: 'Gigantes del Vedado' }
                        ]
                    },
                    {
                        dia: 'Sabado 13 de Junio', esSabado: true,
                        partidos: [
                            { hora: '9:00', equipo1: 'Nacionales', equipo2: 'La Oficina' },
                            { hora: '10:40', equipo1: 'Carlos x Siempre', equipo2: 'Los Santiagueros' },
                            { hora: '12:20', equipo1: 'Bebedores', equipo2: 'W. Sox' },
                            { hora: '2:00', equipo1: 'Wao Pedro', equipo2: 'Huracanes' },
                            { hora: '3:40', equipo1: 'Metros', equipo2: 'Indios' }
                        ]
                    }
                ]
            },
            {
                numero: 6, fechas: [
                    {
                        dia: 'Viernes 19 de Junio', esSabado: false,
                        partidos: [
                            { hora: '10:00', equipo1: 'Gigantes del Vedado', equipo2: 'Alazanes' },
                            { hora: '11:40', equipo1: 'W. Sox', equipo2: 'La Oficina' },
                            { hora: '1:20', equipo1: 'Metros', equipo2: 'Nacionales' },
                            { hora: '3:00', equipo1: 'Union', equipo2: 'Los Santiagueros' },
                            { hora: '4:40', equipo1: 'Indios', equipo2: 'Indomables' }
                        ]
                    },
                    {
                        dia: 'Sabado 20 de Junio', esSabado: true,
                        partidos: [
                            { hora: '9:00', equipo1: 'Titanes', equipo2: 'Wao Pedro' },
                            { hora: '10:40', equipo1: 'Royals del Cerro', equipo2: 'Guerreros de CH' },
                            { hora: '12:20', equipo1: 'Carlos x Siempre', equipo2: 'Guerreros de PN' },
                            { hora: '2:00', equipo1: 'Bebedores', equipo2: 'Tiburones del Este' },
                            { hora: '3:40', equipo1: 'Avengers', equipo2: 'Huracanes' }
                        ]
                    }
                ]
            },
            {
                numero: 7, fechas: [
                    {
                        dia: 'Viernes 26 de Junio', esSabado: false,
                        partidos: [
                            { hora: '10:00', equipo1: 'Huracanes', equipo2: 'Los Santiagueros' },
                            { hora: '11:40', equipo1: 'Guerreros de CH', equipo2: 'Union' },
                            { hora: '1:20', equipo1: 'Bebedores', equipo2: 'Alazanes' },
                            { hora: '3:00', equipo1: 'Avengers', equipo2: 'Guerreros de PN' },
                            { hora: '4:40', equipo1: 'Tiburones del Este', equipo2: 'Nacionales' }
                        ]
                    },
                    {
                        dia: 'Sabado 27 de Junio', esSabado: true,
                        partidos: [
                            { hora: '9:00', equipo1: 'Gigantes del Vedado', equipo2: 'Indomables' },
                            { hora: '10:40', equipo1: 'Royals del Cerro', equipo2: 'Wao Pedro' },
                            { hora: '12:20', equipo1: 'La Oficina', equipo2: 'Indios' },
                            { hora: '2:00', equipo1: 'Metros', equipo2: 'W. Sox' },
                            { hora: '3:40', equipo1: 'Carlos x Siempre', equipo2: 'Titanes' }
                        ]
                    }
                ]
            },
            {
                numero: 8, fechas: [
                    {
                        dia: 'Viernes 3 de Julio', esSabado: false,
                        partidos: [
                            { hora: '10:00', equipo1: 'Bebedores', equipo2: 'La Oficina' },
                            { hora: '11:40', equipo1: 'Indomables', equipo2: 'W. Sox' },
                            { hora: '1:20', equipo1: 'Metros', equipo2: 'Alazanes' },
                            { hora: '3:00', equipo1: 'Union', equipo2: 'Carlos x Siempre' },
                            { hora: '4:40', equipo1: 'Huracanes', equipo2: 'Guerreros de CH' }
                        ]
                    },
                    {
                        dia: 'Sabado 4 de Julio', esSabado: true,
                        partidos: [
                            { hora: '9:00', equipo1: 'Wao Pedro', equipo2: 'Avengers' },
                            { hora: '10:40', equipo1: 'Los Santiagueros', equipo2: 'Guerreros de PN' },
                            { hora: '12:20', equipo1: 'Indios', equipo2: 'Tiburones del Este' },
                            { hora: '2:00', equipo1: 'Nacionales', equipo2: 'Gigantes del Vedado' },
                            { hora: '3:40', equipo1: 'Titanes', equipo2: 'Royals del Cerro' }
                        ]
                    }
                ]
            },
            {
                numero: 9, fechas: [
                    {
                        dia: 'Viernes 10 de Julio', esSabado: false,
                        partidos: [
                            { hora: '10:00', equipo1: 'Guerreros de PN', equipo2: 'Wao Pedro' },
                            { hora: '11:40', equipo1: 'Gigantes del Vedado', equipo2: 'Indios' },
                            { hora: '1:20', equipo1: 'Huracanes', equipo2: 'Titanes' },
                            { hora: '3:00', equipo1: 'Tiburones del Este', equipo2: 'W. Sox' },
                            { hora: '4:40', equipo1: 'Union', equipo2: 'Avengers' }
                        ]
                    },
                    {
                        dia: 'Sabado 11 de Julio', esSabado: true,
                        partidos: [
                            { hora: '9:00', equipo1: 'Guerreros de CH', equipo2: 'Carlos x Siempre' },
                            { hora: '10:40', equipo1: 'Alazanes', equipo2: 'La Oficina' },
                            { hora: '12:20', equipo1: 'Nacionales', equipo2: 'Indomables' },
                            { hora: '2:00', equipo1: 'Royals del Cerro', equipo2: 'Los Santiagueros' },
                            { hora: '3:40', equipo1: 'Metros', equipo2: 'Bebedores' }
                        ]
                    }
                ]
            }
        ]; module.exports = jornadasData;