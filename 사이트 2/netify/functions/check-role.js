exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "Method Not Allowed" };
  }

  const botToken = process.env.DISCORD_BOT_TOKEN;
  const guildId = process.env.GUILD_ID;
  const allowedRoles = (process.env.ALLOWED_ROLE_IDS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  try {
    const { userId } = JSON.parse(event.body || "{}");
    if (!userId || !botToken || !guildId || allowedRoles.length === 0) {
      return {
        statusCode: 200,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ allowed: false, reason: "config_or_user_missing" })
      };
    }

    const res = await fetch(
      `https://discord.com/api/v10/guilds/${encodeURIComponent(guildId)}/members/${encodeURIComponent(userId)}`,
      {
        headers: { Authorization: `Bot ${botToken}` }
      }
    );

    if (!res.ok) {
      return {
        statusCode: 200,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ allowed: false, reason: "not_in_guild" })
      };
    }

    const member = await res.json();
    const memberRoles = Array.isArray(member.roles) ? member.roles : [];
    const allowed = memberRoles.some((roleId) => allowedRoles.includes(String(roleId)));

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ allowed })
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ allowed: false, error: err.message })
    };
  }
};