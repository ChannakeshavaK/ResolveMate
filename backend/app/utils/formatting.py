def format_inr(amount: float) -> str:
    """Format a number in Indian Rupee (INR) comma grouping, e.g. ₹1,25,499.00."""
    try:
        value = float(amount)
    except (TypeError, ValueError):
        return "₹0.00"

    sign = "-" if value < 0 else ""
    value = abs(value)
    whole, dec = f"{value:.2f}".split(".")
    if len(whole) <= 3:
        formatted = whole
    else:
        last3 = whole[-3:]
        rest = whole[:-3]
        groups = []
        while len(rest) > 2:
            groups.append(rest[-2:])
            rest = rest[:-2]
        if rest:
            groups.append(rest)
        formatted = ",".join(reversed(groups)) + "," + last3
    return f"{sign}₹{formatted}.{dec}"
