# Puro Humo

An unofficial app for building hypothetical squads for Argentine football clubs, starting with the Liga Profesional and the Primera Nacional. Users buy, sell, loan and release players, see how much money comes in and goes out, and share the result. The name means "pure smoke": everything in it is hypothetical.

Each term lists its Spanish UI label after _UI (es)_.

## Clubs and players

**League**:
A competition whose **Clubs** can be chosen for a **Build**, such as the Liga Profesional or the Primera Nacional. Each league has its own **Squad rules** for each season.
_UI (es)_: Liga
_Avoid_: Tournament, division, category

**Club**:
A club that plays in a **League**. In each **Build**, the user manages exactly one **Club**; every other club is a counterparty.
_UI (es)_: Club
_Avoid_: Team (ambiguous with squad), institution

**Real squad**:
The **Players** who belong to a **Club** today according to the source data, before any **Move**.
_UI (es)_: Plantel real
_Avoid_: Original squad, base team

**Player**:
A footballer with a position, age, nationality, **Market value** and **Form**.
_UI (es)_: Jugador
_Avoid_: Footballer

**Foreign slot**:
Whether a **Player** counts against the foreign-player cap. A **Player** with Argentine citizenship, by birth or naturalisation, does not. The user can mark a **Player** as naturalised when the source data lags.
_UI (es)_: Cupo de extranjero
_Avoid_: Foreigner (nationality alone does not decide it)

**Custom player**:
A **Player** the user adds by hand to a **Build** because they are not in the source data.
_UI (es)_: Jugador creado
_Avoid_: Fake player, made-up player

**Head coach**:
The manager of the **Club** shown in a **Build**. Users can change the head coach, and doing so involves no money.
_UI (es)_: Técnico
_Avoid_: Coach, manager, DT

**Market value**:
What a **Player** is worth according to the source data, in USD. It never changes inside the app.
_UI (es)_: Valor de mercado
_Avoid_: Price, valuation

**Estimated value**:
A value in USD that Puro Humo calculates for a **Player** who has no **Market value** in the source data, from age, **Form**, minutes played and **League**. It is always labelled as an estimate.
_UI (es)_: Valor estimado
_Avoid_: Market value (reserved for the source figure), fair price

**Form**:
A percentage summarising how well a **Player** has played in their recent official matches. **Team form** is the average of the **Starters'** form.
_UI (es)_: Rendimiento
_Avoid_: Level, rating (rating is the raw per-match source figure)

## Rumours

**Rumour**:
A possible transfer of a **Player** reported by a news source, with origin club, destination club, a source link, a date and, if known, an estimated fee in USD. Only **Rumours** a curator has approved exist in the app.
_UI (es)_: Rumor
_Avoid_: Gossip, report

**Rumour suggestion**:
A news item detected automatically that might be a **Rumour** and is waiting for a curator to approve or discard it.
_UI (es)_: Sugerencia de rumor
_Avoid_: Pending rumour, candidate

## Moves

**Move**:
A hypothetical action the user takes on any **Player**, whether or not there is a **Rumour** about them. An incoming move is a **Purchase**, **Release-clause purchase**, **Free signing** or **Loan in**. An outgoing move is a **Sale**, **Loan out** or **Release**.
_UI (es)_: Operación
_Avoid_: Transfer (ambiguous: real or hypothetical), transaction, signing

**Signing**:
A **Player** who joins the **Club** through an incoming **Move**.
_UI (es)_: Refuerzo
_Avoid_: Addition, newcomer

**Departure**:
A **Player** who leaves the **Club** through an outgoing **Move**.
_UI (es)_: Baja
_Avoid_: Exit, outgoing player

**Purchase**:
An incoming **Move** that brings a **Player** from another club permanently for a **Move price**.
_UI (es)_: Compra
_Avoid_: Signing, buy

**Release-clause purchase**:
A **Purchase** whose price is the **Player's** release clause, entered by the user.
_UI (es)_: Compra por cláusula
_Avoid_: Buyout (ambiguous with **Release**)

**Free signing**:
An incoming **Move** that brings a **Player** with no contract, with no fee for the transfer.
_UI (es)_: Llegada de libre
_Avoid_: Free agent signing

**Loan in**:
An incoming **Move** that brings a **Player** temporarily, with an optional loan fee and an optional **Purchase option**.
_UI (es)_: Llegada a préstamo
_Avoid_: Loan (without direction)

**Sale**:
An outgoing **Move** that sends a **Player** away permanently for a **Move price**, adjusted by the **Rights share**.
_UI (es)_: Venta
_Avoid_: Transfer, exit

**Loan out**:
An outgoing **Move** that sends a **Player** to another club temporarily, with an optional loan fee paid to the **Club**.
_UI (es)_: Salida a préstamo
_Avoid_: Loan (without direction)

**Release**:
An outgoing **Move** that lets a **Player** go for nothing, with an optional severance paid by the **Club**.
_UI (es)_: Liberación
_Avoid_: Termination, buyout, firing

**Purchase option**:
The agreed amount for keeping a loaned **Player** permanently at the end of the loan. It is for information only and does not affect the **Balance**.
_UI (es)_: Opción de compra
_Avoid_: Mandatory fee

**Destination**:
The club a **Departure** goes to. It is optional; when there is a **Rumour**, it comes from the **Rumour**.
_UI (es)_: Destino
_Avoid_: Buyer

**Move price**:
The amount of a **Move** in USD. By default it is the **Rumour's** fee if there is one, otherwise the **Market value**, otherwise the **Estimated value**. The user can change it, and its origin is recorded as rumour, market value or custom.
_UI (es)_: Precio de operación
_Avoid_: Cost, value

**Rights share**:
The fraction of a **Player's** economic rights that the **Club** owns. In a **Sale**, the club keeps the **Move price** multiplied by this share.
_UI (es)_: % de derechos
_Avoid_: Pass percentage

**Salary**:
What a **Player** earns per year, in USD. It is optional and entered by the user. The sum of salaries is shown separately and never enters the **Balance**.
_UI (es)_: Salario
_Avoid_: Wage, pay

## Builds

**Build**:
What the user creates: one **Club**, its **Moves**, and the resulting squad with its **Formation** and totals. It is what gets saved and shared.
_UI (es)_: Humo — _UI (en)_: Pipe dream
_Avoid_: Simulation, team, lineup, armado

**Starters**:
The 11 **Players** of a **Build** placed on the pitch in a **Formation**.
_UI (es)_: Titulares
_Avoid_: First eleven, lineup

**Substitutes**:
The **Players** of a **Build** who are not **Starters**.
_UI (es)_: Suplentes
_Avoid_: Bench, reserves

**Formation**:
How the **Starters** are distributed on the pitch, as numbers of defenders, midfielders and forwards. It is either a predefined formation or one the user creates.
_UI (es)_: Formación
_Avoid_: Tactic, system, shape

**Balance**:
The net money the **Moves** of a **Build** generate: what comes in through outgoing moves minus what goes out through incoming moves, in USD. If the user entered a **Starting budget**, it is added to that amount.
_UI (es)_: Balance
_Avoid_: Cash, profit

**Starting budget**:
An optional amount in USD that the user declares as the **Club's** starting point. When omitted, it is 0.
_UI (es)_: Presupuesto inicial
_Avoid_: Funds, cash

**Squad value**:
The sum of the **Market values** of all **Players** in a **Build**, compared with the **Real squad's**.
_UI (es)_: Valor del plantel
_Avoid_: Team price, total value

**Squad rules**:
The official registration rules of a **League** for a season, such as the foreign-player cap and the loans-out limit, that a **Build** must satisfy before it can be shared.
_UI (es)_: Reglamento
_Avoid_: Constraints, validations
