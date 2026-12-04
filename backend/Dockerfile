# ---- Étape 1 : compilation avec Maven + JDK 17 ----
FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -q -B dependency:go-offline
COPY src ./src
RUN mvn -q -B package -DskipTests

# ---- Étape 2 : exécution avec un JRE léger ----
FROM eclipse-temurin:17-jre-alpine
WORKDIR /app
COPY --from=build /app/target/shoply-api.jar app.jar
RUN mkdir -p /data && chown -R 100:101 /data
USER 100:101
ENV PORT=5000 DB_PATH=/data/shoply
VOLUME ["/data"]
EXPOSE 5000
ENTRYPOINT ["java", "-jar", "app.jar"]
