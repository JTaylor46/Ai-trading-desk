# Risk management

REFLEX is deterministic and independent from AI. It validates positive numeric inputs, direction-consistent entry/stop/target structure, risk budget and minimum reward-to-risk before returning an approved quantity.

The initial validator is a pure calculation primitive, not a complete portfolio risk service. Before paper trading, add account-level exposure, concurrent-position limits, daily loss limits, drawdown controls, stale data rejection, duplicate-position protection, fees, slippage and an operator kill switch.

Live order execution is intentionally absent.
