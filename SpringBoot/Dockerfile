# Build stage
FROM maven:3.10.2-eclipse-temurin-27-alpine AS build
WORKDIR /app

# Copy pom.xml and download dependencies
COPY pom.xml .
RUN mvn dependency:go-offline -B

# Copy source code and build
COPY src ./src
RUN mvn clean package -DskipTests -B

# Runtime stage
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

# Create non-root user and its uploads directory
RUN addgroup -S appgroup && adduser -S appuser -G appgroup \
    && mkdir uploads && chown appuser:appgroup uploads
USER appuser

# Copy the built jar
COPY --from=build /app/target/*.jar app.jar

EXPOSE 3000

ENTRYPOINT ["java", "-jar", "app.jar"]
